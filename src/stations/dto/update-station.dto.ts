import {
  IsString,
  IsNumber,
  IsEnum,
  IsOptional,
  IsArray,
  ValidateNested,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { StationStatus } from '../schemas/station.schema';
import { LocationDto, SocketDto } from './create-station.dto';

export class UpdateStationDto {
  @ApiPropertyOptional({ example: 'Downtown Charging Hub' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ example: '123 Main Street, Baghdad' })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional({ enum: StationStatus })
  @IsEnum(StationStatus)
  @IsOptional()
  status?: StationStatus;

  @ApiPropertyOptional({ example: 0.35 })
  @IsNumber()
  @Min(0.01)
  @IsOptional()
  pricePerKwh?: number;

  @ApiPropertyOptional({ type: () => LocationDto })
  @ValidateNested()
  @Type(() => LocationDto)
  @IsOptional()
  location?: LocationDto;

  @ApiPropertyOptional({ type: [SocketDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SocketDto)
  @IsOptional()
  sockets?: SocketDto[];
}
