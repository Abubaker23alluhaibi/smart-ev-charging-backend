import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { RealtimeGateway } from './realtime.gateway';
import { RealtimeService } from './realtime.service';
import { PowerSimulationService } from './power-simulation.service';
import { Reservation, ReservationSchema } from '../reservations/schemas/reservation.schema';
import { Station, StationSchema } from '../stations/schemas/station.schema';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    JwtModule.register({}),
    ConfigModule,
    MongooseModule.forFeature([
      { name: Reservation.name, schema: ReservationSchema },
      { name: Station.name, schema: StationSchema },
    ]),
    NotificationsModule,
  ],
  providers: [RealtimeGateway, RealtimeService, PowerSimulationService],
  exports: [RealtimeService],
})
export class RealtimeModule {}
