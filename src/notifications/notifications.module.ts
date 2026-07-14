import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '../users/schemas/user.schema';
import { Reservation, ReservationSchema } from '../reservations/schemas/reservation.schema';
import { NotificationsService } from './notifications.service';
import { SchedulerService } from './scheduler.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Reservation.name, schema: ReservationSchema },
    ]),
  ],
  providers: [NotificationsService, SchedulerService],
  exports: [NotificationsService, SchedulerService],
})
export class NotificationsModule {}
