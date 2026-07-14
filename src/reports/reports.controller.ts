import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { ReportDateRangeDto, ExportReportDto } from './dto/report-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../users/schemas/user.schema';

@ApiTags('Reports')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('revenue')
  @Roles(UserRole.SUPER_ADMIN, UserRole.STATION_MANAGER)
  @ApiOperation({ summary: 'Revenue aggregation report (paginated by station)' })
  @ApiResponse({ status: 200, description: 'Revenue summary and per-station breakdown.' })
  getRevenue(@CurrentUser() user: JwtPayload, @Query() query: ReportDateRangeDto) {
    return this.reportsService.getRevenue(user, query);
  }

  @Get('energy')
  @Roles(UserRole.SUPER_ADMIN, UserRole.STATION_MANAGER)
  @ApiOperation({ summary: 'Energy consumption report (kWh, paginated by station)' })
  @ApiResponse({ status: 200, description: 'Energy summary and per-station breakdown.' })
  getEnergy(@CurrentUser() user: JwtPayload, @Query() query: ReportDateRangeDto) {
    return this.reportsService.getEnergy(user, query);
  }

  @Get('export')
  @Roles(UserRole.SUPER_ADMIN, UserRole.STATION_MANAGER)
  @ApiOperation({ summary: 'Export metadata for PDF/Excel generation (frontend builds file)' })
  @ApiResponse({ status: 200, description: 'Export metadata with filename, columns, row count.' })
  getExportMetadata(@CurrentUser() user: JwtPayload, @Query() query: ExportReportDto) {
    return this.reportsService.getExportMetadata(user, query);
  }
}
