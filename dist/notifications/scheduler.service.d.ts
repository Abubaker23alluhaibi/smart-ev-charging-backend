import { Model } from 'mongoose';
import { ReservationDocument } from '../reservations/schemas/reservation.schema';
import { NotificationsService } from './notifications.service';
export declare class SchedulerService {
    private readonly reservationModel;
    private readonly notificationsService;
    private readonly logger;
    constructor(reservationModel: Model<ReservationDocument>, notificationsService: NotificationsService);
    handleCron(): Promise<void>;
    checkReminders(): Promise<number>;
}
