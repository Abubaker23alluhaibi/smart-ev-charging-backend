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
exports.StationsService = void 0;
const common_1 = require("@nestjs/common");
const cache_manager_1 = require("@nestjs/cache-manager");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const station_schema_1 = require("./schemas/station.schema");
const reservation_schema_1 = require("../reservations/schemas/reservation.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const pagination_dto_1 = require("../common/dto/pagination.dto");
const realtime_service_1 = require("../realtime/realtime.service");
const ACTIVE_RESERVATION_STATUSES = [reservation_schema_1.ReservationStatus.PENDING, reservation_schema_1.ReservationStatus.CONFIRMED];
let StationsService = class StationsService {
    stationModel;
    reservationModel;
    realtimeService;
    cacheManager;
    constructor(stationModel, reservationModel, realtimeService, cacheManager) {
        this.stationModel = stationModel;
        this.reservationModel = reservationModel;
        this.realtimeService = realtimeService;
        this.cacheManager = cacheManager;
    }
    async create(dto, user) {
        const managerId = this.resolveManagerId(dto.managerId, user);
        const existing = await this.stationModel.findOne({ code: dto.code.toUpperCase() }).exec();
        if (existing) {
            throw new common_1.ConflictException(`Station code '${dto.code}' is already in use.`);
        }
        const station = new this.stationModel({
            code: dto.code.toUpperCase(),
            name: dto.name,
            address: dto.address,
            managerId: new mongoose_2.Types.ObjectId(managerId),
            pricePerKwh: dto.pricePerKwh,
            sockets: dto.sockets,
            location: dto.location
                ? { type: 'Point', coordinates: [dto.location.lng, dto.location.lat] }
                : undefined,
        });
        try {
            const saved = await station.save();
            await this.cacheManager.clear();
            return saved;
        }
        catch (err) {
            if (err?.code === 11000) {
                throw new common_1.ConflictException(`Station code '${dto.code}' is already in use.`);
            }
            throw err;
        }
    }
    async findAll(user, page = 1, limit = 20) {
        const filter = this.buildScopeFilter(user);
        const skip = (page - 1) * limit;
        const [data, total] = await Promise.all([
            this.stationModel.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }).exec(),
            this.stationModel.countDocuments(filter).exec(),
        ]);
        return (0, pagination_dto_1.buildPaginatedResult)(data, total, page, limit);
    }
    async findById(id, user) {
        const station = await this.stationModel.findOne({ _id: id, deletedAt: null }).exec();
        if (!station) {
            throw new common_1.NotFoundException('Station not found.');
        }
        this.assertCanAccess(station, user);
        return station;
    }
    async update(id, dto, user) {
        const station = await this.findById(id, user);
        const previousStatus = station.status;
        if (dto.name !== undefined)
            station.name = dto.name;
        if (dto.address !== undefined)
            station.address = dto.address;
        if (dto.status !== undefined)
            station.status = dto.status;
        if (dto.pricePerKwh !== undefined)
            station.pricePerKwh = dto.pricePerKwh;
        if (dto.location !== undefined) {
            station.location = {
                type: 'Point',
                coordinates: [dto.location.lng, dto.location.lat],
            };
        }
        if (dto.sockets !== undefined) {
            station.sockets = dto.sockets;
        }
        const saved = await station.save();
        await this.cacheManager.clear();
        if (dto.status !== undefined && dto.status !== previousStatus) {
            this.realtimeService.emitStationStatus({
                stationId: saved._id.toString(),
                status: saved.status,
                timestamp: new Date().toISOString(),
            });
        }
        return saved;
    }
    async softDelete(id, user) {
        if (user.role !== user_schema_1.UserRole.SUPER_ADMIN) {
            throw new common_1.ForbiddenException('Only Super Admin can delete stations.');
        }
        const station = await this.stationModel.findOne({ _id: id, deletedAt: null }).exec();
        if (!station) {
            throw new common_1.NotFoundException('Station not found.');
        }
        station.deletedAt = new Date();
        station.status = station_schema_1.StationStatus.OFFLINE;
        const saved = await station.save();
        const activeBookings = await this.reservationModel
            .find({
            stationId: station._id,
            status: { $in: ACTIVE_RESERVATION_STATUSES },
        })
            .exec();
        if (activeBookings.length > 0) {
            await this.reservationModel
                .updateMany({
                stationId: station._id,
                status: { $in: ACTIVE_RESERVATION_STATUSES },
            }, { $set: { status: reservation_schema_1.ReservationStatus.CANCELLED } })
                .exec();
            const now = new Date().toISOString();
            for (const booking of activeBookings) {
                this.realtimeService.emitReservationUpdated({
                    reservationId: booking._id.toString(),
                    stationId: id,
                    status: reservation_schema_1.ReservationStatus.CANCELLED,
                    timestamp: now,
                });
            }
        }
        this.realtimeService.emitStationStatus({
            stationId: id,
            status: station_schema_1.StationStatus.OFFLINE,
            timestamp: new Date().toISOString(),
        });
        await this.cacheManager.clear();
        return saved;
    }
    async findActiveById(stationId) {
        return this.stationModel
            .findOne({
            _id: stationId,
            deletedAt: null,
            status: { $ne: station_schema_1.StationStatus.OFFLINE },
        })
            .exec();
    }
    findSocketInStation(station, socketId) {
        return station.sockets.find((s) => s._id?.toString() === socketId);
    }
    async findAvailable(page = 1, limit = 20) {
        const cacheKey = `stations:available:${page}:${limit}`;
        try {
            const cached = await this.cacheManager.get(cacheKey);
            if (cached) {
                return cached;
            }
        }
        catch (err) {
        }
        const filter = {
            deletedAt: null,
            status: station_schema_1.StationStatus.AVAILABLE,
            sockets: {
                $elemMatch: { status: station_schema_1.SocketStatus.AVAILABLE },
            },
        };
        const skip = (page - 1) * limit;
        const [data, total] = await Promise.all([
            this.stationModel.find(filter).skip(skip).limit(limit).sort({ name: 1 }).exec(),
            this.stationModel.countDocuments(filter).exec(),
        ]);
        const result = (0, pagination_dto_1.buildPaginatedResult)(data, total, page, limit);
        try {
            await this.cacheManager.set(cacheKey, result, 60000);
        }
        catch (err) {
        }
        return result;
    }
    async findNearby(query, page = 1, limit = 20) {
        const maxDistance = query.maxDistance ?? 10000;
        const cacheKey = `stations:nearby:${query.lat}:${query.lng}:${maxDistance}:${page}:${limit}`;
        try {
            const cached = await this.cacheManager.get(cacheKey);
            if (cached) {
                return cached;
            }
        }
        catch (err) {
        }
        const filter = {
            deletedAt: null,
            status: { $ne: station_schema_1.StationStatus.OFFLINE },
            location: {
                $nearSphere: {
                    $geometry: {
                        type: 'Point',
                        coordinates: [query.lng, query.lat],
                    },
                    $maxDistance: maxDistance,
                },
            },
        };
        const skip = (page - 1) * limit;
        const [data, total] = await Promise.all([
            this.stationModel.find(filter).skip(skip).limit(limit).exec(),
            this.stationModel.countDocuments({
                deletedAt: null,
                status: { $ne: station_schema_1.StationStatus.OFFLINE },
                location: {
                    $geoWithin: {
                        $centerSphere: [[query.lng, query.lat], maxDistance / 6378100],
                    },
                },
            }).exec(),
        ]);
        const result = (0, pagination_dto_1.buildPaginatedResult)(data, total, page, limit);
        try {
            await this.cacheManager.set(cacheKey, result, 60000);
        }
        catch (err) {
        }
        return result;
    }
    async getSchedule(stationId, query) {
        const station = await this.stationModel.findOne({ _id: stationId, deletedAt: null }).exec();
        if (!station) {
            throw new common_1.NotFoundException('Station not found.');
        }
        const from = query.from ? new Date(query.from) : new Date();
        const to = query.to
            ? new Date(query.to)
            : new Date(from.getTime() + 7 * 24 * 60 * 60 * 1000);
        if (isNaN(from.getTime()) || isNaN(to.getTime())) {
            throw new common_1.BadRequestException('Invalid date format. Use ISO 8601 UTC.');
        }
        if (to.getTime() <= from.getTime()) {
            throw new common_1.BadRequestException('`to` must be after `from`.');
        }
        const reservations = await this.reservationModel
            .find({
            stationId: new mongoose_2.Types.ObjectId(stationId),
            status: { $in: ACTIVE_RESERVATION_STATUSES },
            startTime: { $lt: to },
            endTime: { $gt: from },
        })
            .sort({ startTime: 1 })
            .exec();
        const socketMap = new Map(station.sockets.map((s) => [s._id?.toString(), s.label]));
        const bookedSlots = reservations.map((r) => ({
            socketId: r.socketId.toString(),
            socketLabel: socketMap.get(r.socketId.toString()) ?? 'Unknown',
            startTime: r.startTime,
            endTime: r.endTime,
            status: r.status,
        }));
        return {
            stationId,
            from,
            to,
            bookedSlots,
        };
    }
    async isManagedBy(stationId, managerUserId) {
        const station = await this.stationModel
            .findOne({ _id: stationId, deletedAt: null })
            .exec();
        return station?.managerId.toString() === managerUserId;
    }
    async findStationIdsByManager(managerUserId) {
        const stations = await this.stationModel
            .find({ managerId: new mongoose_2.Types.ObjectId(managerUserId), deletedAt: null })
            .select('_id')
            .exec();
        return stations.map((s) => s._id);
    }
    resolveManagerId(managerId, user) {
        if (user.role === user_schema_1.UserRole.SUPER_ADMIN) {
            if (!managerId) {
                throw new common_1.BadRequestException('managerId is required when creating a station as Super Admin.');
            }
            return managerId;
        }
        return user.sub;
    }
    buildScopeFilter(user) {
        const base = { deletedAt: null };
        if (user.role === user_schema_1.UserRole.SUPER_ADMIN) {
            return base;
        }
        return { ...base, managerId: new mongoose_2.Types.ObjectId(user.sub) };
    }
    assertCanAccess(station, user) {
        if (user.role === user_schema_1.UserRole.SUPER_ADMIN) {
            return;
        }
        if (station.managerId.toString() !== user.sub) {
            throw new common_1.ForbiddenException('You do not have permission to access this station.');
        }
    }
};
exports.StationsService = StationsService;
exports.StationsService = StationsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(station_schema_1.Station.name)),
    __param(1, (0, mongoose_1.InjectModel)(reservation_schema_1.Reservation.name)),
    __param(3, (0, common_1.Inject)(cache_manager_1.CACHE_MANAGER)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        realtime_service_1.RealtimeService, Object])
], StationsService);
//# sourceMappingURL=stations.service.js.map