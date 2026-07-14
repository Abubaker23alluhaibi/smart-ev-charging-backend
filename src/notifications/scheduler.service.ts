import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Reservation, ReservationDocument, ReservationStatus } from '../reservations/schemas/reservation.schema';
import { NotificationsService } from './notifications.service';

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(
    @InjectModel(Reservation.name)
    private readonly reservationModel: Model<ReservationDocument>,
    private readonly notificationsService: NotificationsService,
  ) {}

  @Cron('0 * * * * *') // Runs every minute
  async handleCron(): Promise<void> {
    this.logger.debug('Running booking reminders cron...');
    await this.checkReminders();
  }

  async checkReminders(): Promise<number> {
    const now = new Date();
    const fifteenMinutesLater = new Date(now.getTime() + 15 * 60 * 1000);

    const upcomingReservations = await this.reservationModel
      .find({
        status: ReservationStatus.CONFIRMED,
        reminderSent: { $ne: true },
        startTime: { $gte: now, $lte: fifteenMinutesLater },
      })
      .exec();

    if (upcomingReservations.length === 0) {
      return 0;
    }

    this.logger.log(
      `Found ${upcomingReservations.length} upcoming reservations starting within 15 minutes. Dispatching reminders.`,
    );

    for (const reservation of upcomingReservations) {
      try {
        await this.notificationsService.sendPushNotification(
          reservation.userId.toString(),
          {
            title: 'Upcoming Booking Reminder',
            body: `Your charging reservation starts in 15 minutes.`,
            data: {
              reservationId: reservation._id.toString(),
              stationId: reservation.stationId.toString(),
              socketId: reservation.socketId.toString(),
            },
          },
        );

        // Update reminderSent status to true
        await this.reservationModel.findByIdAndUpdate(reservation._id, {
          $set: { reminderSent: true },
        }).exec();
      } catch (err) {
        this.logger.error(
          `Failed to send reminder for reservation ${reservation._id}: ${
            err instanceof Error ? err.message : err
          }`,
        );
      }
    }

    return upcomingReservations.length;
  }
}
