import { ConnectorType } from '../../users/schemas/user.schema';
import { SocketStatus } from '../schemas/station.schema';
export declare class SocketDto {
    label: string;
    type: ConnectorType;
    maxPowerKw: number;
    status?: SocketStatus;
}
export declare class LocationDto {
    lng: number;
    lat: number;
}
export declare class CreateStationDto {
    code: string;
    name: string;
    address: string;
    managerId?: string;
    pricePerKwh: number;
    location?: LocationDto;
    sockets: SocketDto[];
}
