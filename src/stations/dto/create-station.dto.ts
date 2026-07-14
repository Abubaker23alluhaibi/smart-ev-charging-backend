import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsEnum,
  IsOptional,
  IsArray,
  ValidateNested,
  Min,
  Max,
  IsMongoId,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ConnectorType } from '../../users/schemas/user.schema';
import { SocketStatus } from '../schemas/station.schema';

export class SocketDto {
  @ApiProperty({ example: 'Socket A' })
  @IsString()
  @IsNotEmpty()
  label: string;

  @ApiProperty({ enum: ConnectorType, example: ConnectorType.CCS2 })
  @IsEnum(ConnectorType)
  type: ConnectorType;

  @ApiProperty({ example: 50, description: 'Maximum power in kW' })
  @IsNumber()
  @Min(1)
  maxPowerKw: number;

  @ApiPropertyOptional({ enum: SocketStatus, default: SocketStatus.AVAILABLE })
  @IsEnum(SocketStatus)
  @IsOptional()
  status?: SocketStatus;
}

export class LocationDto {
  @ApiProperty({ example: 44.3661, description: 'Longitude (-180 to 180)' })
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng: number;

  @ApiProperty({ example: 33.3152, description: 'Latitude (-90 to 90)' })
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat: number;
}

export class CreateStationDto {
  @ApiProperty({ example: 'STN-001', description: 'Unique station code' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ example: 'Downtown Charging Hub' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: '123 Main Street, Baghdad' })
  @IsString()
  @IsNotEmpty()
  address: string;

  @ApiPropertyOptional({ description: 'Manager user ID (SUPER_ADMIN only)' })
  @IsMongoId()
  @IsOptional()
  managerId?: string;

  @ApiProperty({ example: 0.35, description: 'Price per kWh (must be > 0)' })
  @IsNumber()
  @Min(0.01)
  pricePerKwh: number;

  @ApiPropertyOptional({ type: () => LocationDto })
  @ValidateNested()
  @Type(() => LocationDto)
  @IsOptional()
  location?: LocationDto;

  @ApiProperty({ type: [SocketDto], description: 'At least one charging socket' })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => SocketDto)
  sockets: SocketDto[];
}
