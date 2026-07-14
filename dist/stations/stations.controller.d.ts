import { StationsService } from './stations.service';
import { CreateStationDto } from './dto/create-station.dto';
import { UpdateStationDto } from './dto/update-station.dto';
import { NearbyStationsQueryDto } from './dto/nearby-stations.dto';
import { ScheduleQueryDto } from './dto/schedule-query.dto';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { PaginationQueryDto } from '../common/dto/pagination.dto';
export declare class StationsController {
    private readonly stationsService;
    constructor(stationsService: StationsService);
    findAll(user: JwtPayload, query: PaginationQueryDto): Promise<import("../common/dto/pagination.dto").PaginatedResult<import("./schemas/station.schema").StationDocument>>;
    create(dto: CreateStationDto, user: JwtPayload): Promise<import("./schemas/station.schema").StationDocument>;
    findAvailable(query: PaginationQueryDto): Promise<import("../common/dto/pagination.dto").PaginatedResult<import("./schemas/station.schema").StationDocument>>;
    findNearby(query: NearbyStationsQueryDto): Promise<import("../common/dto/pagination.dto").PaginatedResult<import("./schemas/station.schema").StationDocument>>;
    getSchedule(id: string, query: ScheduleQueryDto): Promise<import("./dto/schedule-query.dto").StationSchedule>;
    findOne(id: string, user: JwtPayload): Promise<import("./schemas/station.schema").StationDocument>;
    update(id: string, dto: UpdateStationDto, user: JwtPayload): Promise<import("./schemas/station.schema").StationDocument>;
    remove(id: string, user: JwtPayload): Promise<import("./schemas/station.schema").StationDocument>;
}
