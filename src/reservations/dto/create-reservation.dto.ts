import { IsMongoId, IsDateString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateReservationDto {
  @ApiProperty({ description: 'Station ID' })
  @IsMongoId()
  stationId: string;

  @ApiProperty({ description: 'Socket ID within the station' })
  @IsMongoId()
  socketId: string;

  @ApiProperty({ example: '2026-07-15T10:00:00.000Z', description: 'Start time (UTC ISO 8601)' })
  @IsDateString()
  startTime: string;

  @ApiProperty({ example: '2026-07-15T12:00:00.000Z', description: 'End time (UTC ISO 8601)' })
  @IsDateString()
  endTime: string;
}
