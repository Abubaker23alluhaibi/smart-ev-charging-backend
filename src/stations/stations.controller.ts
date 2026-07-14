import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { StationsService } from './stations.service';
import { CreateStationDto } from './dto/create-station.dto';
import { UpdateStationDto } from './dto/update-station.dto';
import { NearbyStationsQueryDto } from './dto/nearby-stations.dto';
import { ScheduleQueryDto } from './dto/schedule-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../users/schemas/user.schema';
import { PaginationQueryDto } from '../common/dto/pagination.dto';

@ApiTags('Stations')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('stations')
export class StationsController {
  constructor(private readonly stationsService: StationsService) {}

  @Get()
  @Roles(UserRole.SUPER_ADMIN, UserRole.STATION_MANAGER)
  @ApiOperation({ summary: 'List stations (admin, paginated)' })
  @ApiResponse({ status: 200, description: 'Paginated list of stations.' })
  findAll(@CurrentUser() user: JwtPayload, @Query() query: PaginationQueryDto) {
    return this.stationsService.findAll(user, query.page, query.limit);
  }

  @Post()
  @Roles(UserRole.SUPER_ADMIN, UserRole.STATION_MANAGER)
  @ApiOperation({ summary: 'Create a new charging station' })
  @ApiResponse({ status: 201, description: 'Station created.' })
  @ApiResponse({ status: 409, description: 'Station code already exists.' })
  create(@Body() dto: CreateStationDto, @CurrentUser() user: JwtPayload) {
    return this.stationsService.create(dto, user);
  }

  @Get('available')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'List stations with available sockets (driver)' })
  @ApiResponse({ status: 200, description: 'Paginated available stations.' })
  findAvailable(@Query() query: PaginationQueryDto) {
    return this.stationsService.findAvailable(query.page, query.limit);
  }

  @Get('nearby')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Find nearby stations by GPS coordinates' })
  @ApiResponse({ status: 200, description: 'Paginated nearby stations.' })
  findNearby(@Query() query: NearbyStationsQueryDto) {
    return this.stationsService.findNearby(query, query.page, query.limit);
  }

  @Get(':id/schedule')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Get booked time slots for scheduler UI' })
  @ApiResponse({ status: 404, description: 'Station not found.' })
  getSchedule(@Param('id') id: string, @Query() query: ScheduleQueryDto) {
    return this.stationsService.getSchedule(id, query);
  }

  @Get(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.STATION_MANAGER)
  @ApiOperation({ summary: 'Get station details' })
  @ApiResponse({ status: 404, description: 'Station not found.' })
  findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.stationsService.findById(id, user);
  }

  @Patch(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.STATION_MANAGER)
  @ApiOperation({ summary: 'Update station' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateStationDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.stationsService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Soft delete station (Super Admin only)' })
  @ApiResponse({ status: 403, description: 'Forbidden for non-admin.' })
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.stationsService.softDelete(id, user);
  }
}
