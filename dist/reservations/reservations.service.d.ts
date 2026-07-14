import { Connection, Model } from 'mongoose';
import { ReservationDocument } from './schemas/reservation.schema';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { StationsService } from '../stations/stations.service';
import { JwtPayload } from '../auth/decorators/current-user.decorator';
import { PaginatedResult } from '../common/dto/pagination.dto';
import { RealtimeService } from '../realtime/realtime.service';
export declare class ReservationsService {
    private readonly reservationModel;
    private readonly connection;
    private readonly stationsService;
    private readonly realtimeService;
    constructor(reservationModel: Model<ReservationDocument>, connection: Connection, stationsService: StationsService, realtimeService: RealtimeService);
    create(dto: CreateReservationDto, user: JwtPayload): Promise<ReservationDocument>;
    findAll(user: JwtPayload, page?: number, limit?: number): Promise<PaginatedResult<ReservationDocument>>;
    findMine(user: JwtPayload, page?: number, limit?: number): Promise<PaginatedResult<ReservationDocument>>;
    findById(id: string, user: JwtPayload): Promise<ReservationDocument>;
    cancel(id: string, user: JwtPayload): Promise<ReservationDocument>;
    private assertCanModify;
    private buildListFilter;
    private validateTimeRange;
}
