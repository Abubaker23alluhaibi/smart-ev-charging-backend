import { OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Model } from 'mongoose';
import { ReservationDocument } from '../reservations/schemas/reservation.schema';
import { StationDocument } from '../stations/schemas/station.schema';
import { RealtimeService } from './realtime.service';
import { NotificationsService } from '../notifications/notifications.service';
export declare class PowerSimulationService implements OnModuleInit, OnModuleDestroy {
    private readonly reservationModel;
    private readonly stationModel;
    private readonly realtimeService;
    private readonly notificationsService;
    private readonly logger;
    private intervalId;
    private readonly sessions;
    constructor(reservationModel: Model<ReservationDocument>, stationModel: Model<StationDocument>, realtimeService: RealtimeService, notificationsService: NotificationsService);
    onModuleInit(): void;
    onModuleDestroy(): void;
    private tick;
}
