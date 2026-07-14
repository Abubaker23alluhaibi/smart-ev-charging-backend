import { IsDateString, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class ScheduleQueryDto {
  @ApiPropertyOptional({
    example: '2026-07-15T00:00:00.000Z',
    description: 'Range start (UTC ISO 8601). Defaults to now.',
  })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({
    example: '2026-07-22T00:00:00.000Z',
    description: 'Range end (UTC ISO 8601). Defaults to 7 days from now.',
  })
  @IsOptional()
  @IsDateString()
  to?: string;
}

export interface BookedSlot {
  socketId: string;
  socketLabel: string;
  startTime: Date;
  endTime: Date;
  status: string;
}

export interface StationSchedule {
  stationId: string;
  from: Date;
  to: Date;
  bookedSlots: BookedSlot[];
}
