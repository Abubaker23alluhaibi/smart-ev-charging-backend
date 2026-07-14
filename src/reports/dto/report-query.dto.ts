import { IsDateString, IsOptional, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';

export class ReportDateRangeDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: '2026-07-01T00:00:00.000Z', description: 'Start date (UTC ISO 8601)' })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({ example: '2026-07-31T23:59:59.999Z', description: 'End date (UTC ISO 8601)' })
  @IsOptional()
  @IsDateString()
  to?: string;
}

export enum ExportFormat {
  PDF = 'pdf',
  EXCEL = 'excel',
}

export class ExportReportDto extends ReportDateRangeDto {
  @ApiPropertyOptional({ enum: ExportFormat, default: ExportFormat.PDF })
  @IsOptional()
  @IsEnum(ExportFormat)
  format?: ExportFormat = ExportFormat.PDF;
}
