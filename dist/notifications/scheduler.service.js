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
var SchedulerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SchedulerService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const reservation_schema_1 = require("../reservations/schemas/reservation.schema");
const notifications_service_1 = require("./notifications.service");
let SchedulerService = SchedulerService_1 = class SchedulerService {
    reservationModel;
    notificationsService;
    logger = new common_1.Logger(SchedulerService_1.name);
    constructor(reservationModel, notificationsService) {
        this.reservationModel = reservationModel;
        this.notificationsService = notificationsService;
    }
    async handleCron() {
        this.logger.debug('Running booking reminders cron...');
        await this.checkReminders();
    }
    async checkReminders() {
        const now = new Date();
        const fifteenMinutesLater = new Date(now.getTime() + 15 * 60 * 1000);
        const upcomingReservations = await this.reservationModel
            .find({
            status: reservation_schema_1.ReservationStatus.CONFIRMED,
            reminderSent: { $ne: true },
            startTime: { $gte: now, $lte: fifteenMinutesLater },
        })
            .exec();
        if (upcomingReservations.length === 0) {
            return 0;
        }
        this.logger.log(`Found ${upcomingReservations.length} upcoming reservations starting within 15 minutes. Dispatching reminders.`);
        for (const reservation of upcomingReservations) {
            try {
                await this.notificationsService.sendPushNotification(reservation.userId.toString(), {
                    title: 'Upcoming Booking Reminder',
                    body: `Your charging reservation starts in 15 minutes.`,
                    data: {
                        reservationId: reservation._id.toString(),
                        stationId: reservation.stationId.toString(),
                        socketId: reservation.socketId.toString(),
                    },
                });
                await this.reservationModel.findByIdAndUpdate(reservation._id, {
                    $set: { reminderSent: true },
                }).exec();
            }
            catch (err) {
                this.logger.error(`Failed to send reminder for reservation ${reservation._id}: ${err instanceof Error ? err.message : err}`);
            }
        }
        return upcomingReservations.length;
    }
};
exports.SchedulerService = SchedulerService;
__decorate([
    (0, schedule_1.Cron)('0 * * * * *'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SchedulerService.prototype, "handleCron", null);
exports.SchedulerService = SchedulerService = SchedulerService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(reservation_schema_1.Reservation.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        notifications_service_1.NotificationsService])
], SchedulerService);
//# sourceMappingURL=scheduler.service.js.map