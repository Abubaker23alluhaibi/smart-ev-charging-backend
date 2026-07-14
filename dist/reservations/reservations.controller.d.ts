import { ReservationsService } from './reservations.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { PaginationQueryDto } from '../common/dto/pagination.dto';
export declare class ReservationsController {
    private readonly reservationsService;
    constructor(reservationsService: ReservationsService);
    create(dto: CreateReservationDto, user: JwtPayload): Promise<import("./schemas/reservation.schema").ReservationDocument>;
    findAll(user: JwtPayload, query: PaginationQueryDto): Promise<import("../common/dto/pagination.dto").PaginatedResult<import("./schemas/reservation.schema").ReservationDocument>>;
    findMine(user: JwtPayload, query: PaginationQueryDto): Promise<import("../common/dto/pagination.dto").PaginatedResult<import("./schemas/reservation.schema").ReservationDocument>>;
    cancel(id: string, user: JwtPayload): Promise<import("./schemas/reservation.schema").ReservationDocument>;
    findOne(id: string, user: JwtPayload): Promise<import("./schemas/reservation.schema").ReservationDocument>;
}
