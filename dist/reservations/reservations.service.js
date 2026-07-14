"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReservationsService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const reservation_schema_1 = require("./schemas/reservation.schema");
const stations_service_1 = require("../stations/stations.service");
const station_schema_1 = require("../stations/schemas/station.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const pagination_dto_1 = require("../common/dto/pagination.dto");
const realtime_service_1 = require("../realtime/realtime.service");
const MIN_DURATION_MS = 30 * 60 * 1000;
const MAX_DURATION_MS = 4 * 60 * 60 * 1000;
const ACTIVE_STATUSES = [reservation_schema_1.ReservationStatus.PENDING, reservation_schema_1.ReservationStatus.CONFIRMED];
let ReservationsService = class ReservationsService {
    reservationModel;
    connection;
    stationsService;
    realtimeService;
    constructor(reservationModel, connection, stationsService, realtimeService) {
        this.reservationModel = reservationModel;
        this.connection = connection;
        this.stationsService = stationsService;
        this.realtimeService = realtimeService;
    }
    async create(dto, user) {
        const startTime = new Date(dto.startTime);
        const endTime = new Date(dto.endTime);
        this.validateTimeRange(startTime, endTime);
        const station = await this.stationsService.findActiveById(dto.stationId);
        if (!station) {
            throw new common_1.BadRequestException('Station is not available.');
        }
        const socket = this.stationsService.findSocketInStation(station, dto.socketId);
        if (!socket) {
            throw new common_1.BadRequestException('Socket not found in this station.');
        }
        if (socket.status === station_schema_1.SocketStatus.MAINTENANCE || station.status === station_schema_1.StationStatus.MAINTENANCE) {
            throw new common_1.BadRequestException('Socket or station is under maintenance.');
        }
        if (socket.status === station_schema_1.SocketStatus.BUSY) {
            throw new common_1.BadRequestException('Socket is currently busy.');
        }
        const durationMs = endTime.getTime() - startTime.getTime();
        const estimatedKwh = (socket.maxPowerKw * durationMs) / (60 * 60 * 1000);
        const totalCost = estimatedKwh * station.pricePerKwh;
        const reservationData = {
            userId: new mongoose_2.Types.ObjectId(user.sub),
            stationId: new mongoose_2.Types.ObjectId(dto.stationId),
            socketId: new mongoose_2.Types.ObjectId(dto.socketId),
            startTime,
            endTime,
            status: reservation_schema_1.ReservationStatus.CONFIRMED,
            estimatedKwh: Math.round(estimatedKwh * 100) / 100,
            totalCost: Math.round(totalCost * 100) / 100,
        };
        const session = await this.connection.startSession();
        try {
            let createdDoc;
            await session.withTransaction(async () => {
                const conflict = await this.reservationModel
                    .findOne({
                    socketId: new mongoose_2.Types.ObjectId(dto.socketId),
                    status: { $in: ACTIVE_STATUSES },
                    startTime: { $lt: endTime },
                    endTime: { $gt: startTime },
                })
                    .session(session)
                    .exec();
                if (conflict) {
                    throw new common_1.ConflictException('This time slot is already booked.');
                }
                const activeStation = await this.stationsService.findActiveById(dto.stationId);
                if (!activeStation) {
                    throw new common_1.BadRequestException('Socket or station is not active.');
                }
                const [doc] = await this.reservationModel.create([reservationData], { session });
                createdDoc = doc;
            });
            if (!createdDoc) {
                throw new common_1.BadRequestException('Failed to create reservation.');
            }
            this.realtimeService.emitReservationUpdated({
                reservationId: createdDoc._id.toString(),
                stationId: dto.stationId,
                status: createdDoc.status,
                timestamp: new Date().toISOString(),
            });
            return createdDoc;
        }
        finally {
            await session.endSession();
        }
    }
    async findAll(user, page = 1, limit = 20) {
        const filter = await this.buildListFilter(user);
        const skip = (page - 1) * limit;
        const [data, total] = await Promise.all([
            this.reservationModel.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }).exec(),
            this.reservationModel.countDocuments(filter).exec(),
        ]);
        return (0, pagination_dto_1.buildPaginatedResult)(data, total, page, limit);
    }
    async findMine(user, page = 1, limit = 20) {
        const skip = (page - 1) * limit;
        const filter = { userId: new mongoose_2.Types.ObjectId(user.sub) };
        const [data, total] = await Promise.all([
            this.reservationModel.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }).exec(),
            this.reservationModel.countDocuments(filter).exec(),
        ]);
        return (0, pagination_dto_1.buildPaginatedResult)(data, total, page, limit);
    }
    async findById(id, user) {
        const reservation = await this.reservationModel.findById(id).exec();
        if (!reservation) {
            throw new common_1.NotFoundException('Reservation not found.');
        }
        if (user.role === user_schema_1.UserRole.DRIVER && reservation.userId.toString() !== user.sub) {
            throw new common_1.ForbiddenException('You do not have permission to view this reservation.');
        }
        if (user.role === user_schema_1.UserRole.STATION_MANAGER) {
            const isManager = await this.stationsService.isManagedBy(reservation.stationId.toString(), user.sub);
            if (!isManager) {
                throw new common_1.ForbiddenException('You do not have permission to view this reservation.');
            }
        }
        return reservation;
    }
    async cancel(id, user) {
        const reservation = await this.reservationModel.findById(id).exec();
        if (!reservation) {
            throw new common_1.NotFoundException('Reservation not found.');
        }
        await this.assertCanModify(reservation, user);
        if (reservation.status === reservation_schema_1.ReservationStatus.CANCELLED ||
            reservation.status === reservation_schema_1.ReservationStatus.COMPLETED) {
            throw new common_1.BadRequestException(`Cannot cancel a reservation with status '${reservation.status}'.`);
        }
        reservation.status = reservation_schema_1.ReservationStatus.CANCELLED;
        const saved = await reservation.save();
        this.realtimeService.emitReservationUpdated({
            reservationId: saved._id.toString(),
            stationId: saved.stationId.toString(),
            status: saved.status,
            timestamp: new Date().toISOString(),
        });
        return saved;
    }
    async assertCanModify(reservation, user) {
        if (user.role === user_schema_1.UserRole.SUPER_ADMIN) {
            return;
        }
        if (user.role === user_schema_1.UserRole.DRIVER) {
            if (reservation.userId.toString() !== user.sub) {
                throw new common_1.ForbiddenException('You do not have permission to cancel this reservation.');
            }
            return;
        }
        if (user.role === user_schema_1.UserRole.STATION_MANAGER) {
            const isManager = await this.stationsService.isManagedBy(reservation.stationId.toString(), user.sub);
            if (!isManager) {
                throw new common_1.ForbiddenException('You do not have permission to cancel this reservation.');
            }
            return;
        }
        throw new common_1.ForbiddenException('You do not have permission to cancel this reservation.');
    }
    async buildListFilter(user) {
        if (user.role === user_schema_1.UserRole.DRIVER) {
            return { userId: new mongoose_2.Types.ObjectId(user.sub) };
        }
        if (user.role === user_schema_1.UserRole.STATION_MANAGER) {
            const stations = await this.stationsService.findStationIdsByManager(user.sub);
            return { stationId: { $in: stations } };
        }
        return {};
    }
    validateTimeRange(startTime, endTime) {
        if (isNaN(startTime.getTime()) || isNaN(endTime.getTime())) {
            throw new common_1.BadRequestException('Invalid date format. Use ISO 8601 UTC.');
        }
        const now = Date.now() - 60 * 1000;
        if (startTime.getTime() < now) {
            throw new common_1.BadRequestException('startTime must not be in the past.');
        }
        if (endTime.getTime() <= startTime.getTime()) {
            throw new common_1.BadRequestException('endTime must be after startTime.');
        }
        const durationMs = endTime.getTime() - startTime.getTime();
        if (durationMs < MIN_DURATION_MS) {
            throw new common_1.BadRequestException('Minimum booking duration is 30 minutes.');
        }
        if (durationMs > MAX_DURATION_MS) {
            throw new common_1.BadRequestException('Maximum booking duration is 4 hours.');
        }
    }
};
exports.ReservationsService = ReservationsService;
exports.ReservationsService = ReservationsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(reservation_schema_1.Reservation.name)),
    __param(1, (0, mongoose_1.InjectConnection)()),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Connection,
        stations_service_1.StationsService,
        realtime_service_1.RealtimeService])
], ReservationsService);
//# sourceMappingURL=reservations.service.js.map