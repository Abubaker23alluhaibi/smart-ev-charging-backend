import { UserRole, ConnectorType } from '../../users/schemas/user.schema';
export declare class VehicleDto {
    make: string;
    model: string;
    connectorType: ConnectorType;
}
export declare class RegisterDto {
    email: string;
    password: string;
    fullName: string;
    role?: UserRole;
    phone?: string;
    vehicle?: VehicleDto;
}
