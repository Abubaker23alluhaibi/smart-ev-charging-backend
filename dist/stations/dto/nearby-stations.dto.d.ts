import { PaginationQueryDto } from '../../common/dto/pagination.dto';
export declare class NearbyStationsQueryDto extends PaginationQueryDto {
    lat: number;
    lng: number;
    maxDistance?: number;
}
