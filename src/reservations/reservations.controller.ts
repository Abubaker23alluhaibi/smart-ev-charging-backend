import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ReservationsService } from './reservations.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../users/schemas/user.schema';
import { PaginationQueryDto } from '../common/dto/pagination.dto';

@ApiTags('Reservations')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Throttle({ default: { limit: 15, ttl: 60000 } })
@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Post()
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Create a reservation (transactional conflict check)' })
  @ApiResponse({ status: 201, description: 'Reservation created.' })
  @ApiResponse({ status: 409, description: 'Time slot already booked.' })
  @ApiResponse({ status: 400, description: 'Invalid time range or duration.' })
  create(@Body() dto: CreateReservationDto, @CurrentUser() user: JwtPayload) {
    return this.reservationsService.create(dto, user);
  }

  @Get()
  @Roles(UserRole.SUPER_ADMIN, UserRole.STATION_MANAGER, UserRole.DRIVER)
  @ApiOperation({ summary: 'List reservations (scoped by role)' })
  findAll(@CurrentUser() user: JwtPayload, @Query() query: PaginationQueryDto) {
    return this.reservationsService.findAll(user, query.page, query.limit);
  }

  @Get('me')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'List own reservations (driver)' })
  findMine(@CurrentUser() user: JwtPayload, @Query() query: PaginationQueryDto) {
    return this.reservationsService.findMine(user, query.page, query.limit);
  }

  @Patch(':id/cancel')
  @Roles(UserRole.SUPER_ADMIN, UserRole.STATION_MANAGER, UserRole.DRIVER)
  @ApiOperation({ summary: 'Cancel a reservation (owner or manager)' })
  @ApiResponse({ status: 200, description: 'Reservation cancelled.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 400, description: 'Already cancelled or completed.' })
  cancel(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.reservationsService.cancel(id, user);
  }

  @Get(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.STATION_MANAGER, UserRole.DRIVER)
  @ApiOperation({ summary: 'Get reservation details' })
  @ApiResponse({ status: 403, description: 'Forbidden for other users reservations.' })
  findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.reservationsService.findById(id, user);
  }
}
