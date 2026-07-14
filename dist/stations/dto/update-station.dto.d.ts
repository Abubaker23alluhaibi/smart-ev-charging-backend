import { StationStatus } from '../schemas/station.schema';
import { LocationDto, SocketDto } from './create-station.dto';
export declare class UpdateStationDto {
    name?: string;
    address?: string;
    status?: StationStatus;
    pricePerKwh?: number;
    location?: LocationDto;
    sockets?: SocketDto[];
}
