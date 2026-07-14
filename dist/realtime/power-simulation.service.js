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
var PowerSimulationService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PowerSimulationService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const reservation_schema_1 = require("../reservations/schemas/reservation.schema");
const station_schema_1 = require("../stations/schemas/station.schema");
const realtime_service_1 = require("./realtime.service");
const notifications_service_1 = require("../notifications/notifications.service");
let PowerSimulationService = PowerSimulationService_1 = class PowerSimulationService {
    reservationModel;
    stationModel;
    realtimeService;
    notificationsService;
    logger = new common_1.Logger(PowerSimulationService_1.name);
    intervalId = null;
    sessions = new Map();
    constructor(reservationModel, stationModel, realtimeService, notificationsService) {
        this.reservationModel = reservationModel;
        this.stationModel = stationModel;
        this.realtimeService = realtimeService;
        this.notificationsService = notificationsService;
    }
    onModuleInit() {
        const enabled = process.env.POWER_SIMULATION_ENABLED !== 'false';
        if (!enabled) {
            this.logger.log('Power simulation disabled.');
            return;
        }
        this.intervalId = setInterval(() => this.tick(), 5000);
        this.logger.log('Power simulation started (5s interval).');
    }
    onModuleDestroy() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
        }
    }
    async tick() {
        const now = new Date();
        const activeReservations = await this.reservationModel
            .find({
            status: reservation_schema_1.ReservationStatus.CONFIRMED,
            startTime: { $lte: now },
            endTime: { $gt: now },
        })
            .exec();
        const activeIds = new Set(activeReservations.map((r) => r._id.toString()));
        for (const key of this.sessions.keys()) {
            if (!activeIds.has(key)) {
                this.sessions.delete(key);
            }
        }
        for (const reservation of activeReservations) {
            const reservationId = reservation._id.toString();
            const station = await this.stationModel.findById(reservation.stationId).exec();
            if (!station)
                continue;
            const socket = station.sockets.find((s) => {
                const id = s._id?.toString?.() ?? String(s._id);
                return id === reservation.socketId.toString();
            });
            if (!socket) {
                this.logger.warn(`Socket ${reservation.socketId} not found on station ${reservation.stationId}`);
                continue;
            }
            let session = this.sessions.get(reservationId);
            if (!session) {
                session = {
                    reservationId,
                    stationId: reservation.stationId.toString(),
                    socketId: reservation.socketId.toString(),
                    maxPowerKw: socket.maxPowerKw,
                    startTime: reservation.startTime,
                    endTime: reservation.endTime,
                    soc: 20,
                };
                this.sessions.set(reservationId, session);
            }
            const elapsed = now.getTime() - session.startTime.getTime();
            const total = session.endTime.getTime() - session.startTime.getTime();
            const progress = Math.min(elapsed / Math.max(total, 1), 1);
            session.soc = Math.min(20 + progress * 80, 100);
            const baseKw = session.maxPowerKw * (0.7 + Math.random() * 0.25);
            const kW = Math.round(baseKw * 10) / 10;
            this.realtimeService.emitSocketPower({
                stationId: session.stationId,
                socketId: session.socketId,
                kW,
                soc: Math.round(session.soc * 10) / 10,
                timestamp: now.toISOString(),
            });
            if (progress >= 0.95 || session.soc >= 98) {
                session.soc = 100;
                await this.reservationModel.findByIdAndUpdate(reservationId, {
                    status: reservation_schema_1.ReservationStatus.COMPLETED,
                    actualKwh: reservation.estimatedKwh,
                });
                this.realtimeService.emitReservationUpdated({
                    reservationId,
                    stationId: session.stationId,
                    status: reservation_schema_1.ReservationStatus.COMPLETED,
                    timestamp: now.toISOString(),
                });
                await this.notificationsService.sendPushNotification(reservation.userId.toString(), {
                    title: 'Charging Completed',
                    body: `Your charging session has completed successfully. Actual energy: ${reservation.estimatedKwh || 0} kWh.`,
                    data: {
                        reservationId,
                        stationId: session.stationId,
                        socketId: session.socketId,
                        status: reservation_schema_1.ReservationStatus.COMPLETED,
                    },
                });
                this.sessions.delete(reservationId);
            }
        }
    }
};
exports.PowerSimulationService = PowerSimulationService;
exports.PowerSimulationService = PowerSimulationService = PowerSimulationService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(reservation_schema_1.Reservation.name)),
    __param(1, (0, mongoose_1.InjectModel)(station_schema_1.Station.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        realtime_service_1.RealtimeService,
        notifications_service_1.NotificationsService])
], PowerSimulationService);
//# sourceMappingURL=power-simulation.service.js.map