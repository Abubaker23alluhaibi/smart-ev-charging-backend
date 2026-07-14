import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { StationsService } from './stations.service';
import { StationsController } from './stations.controller';
import { Station, StationSchema } from './schemas/station.schema';
import { Reservation, ReservationSchema } from '../reservations/schemas/reservation.schema';
import { AuthModule } from '../auth/auth.module';
import { RealtimeModule } from '../realtime/realtime.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Station.name, schema: StationSchema },
      { name: Reservation.name, schema: ReservationSchema },
    ]),
    AuthModule,
    RealtimeModule,
  ],
  controllers: [StationsController],
  providers: [StationsService],
  exports: [StationsService],
})
export class StationsModule {}
