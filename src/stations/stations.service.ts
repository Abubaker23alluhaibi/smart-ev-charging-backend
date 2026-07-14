import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Station, StationDocument, StationStatus, SocketStatus } from './schemas/station.schema';
import { CreateStationDto } from './dto/create-station.dto';
import { UpdateStationDto } from './dto/update-station.dto';
import { NearbyStationsQueryDto } from './dto/nearby-stations.dto';
import { ScheduleQueryDto, StationSchedule } from './dto/schedule-query.dto';
import {
  Reservation,
  ReservationDocument,
  ReservationStatus,
} from '../reservations/schemas/reservation.schema';
import { UserRole } from '../users/schemas/user.schema';
import { JwtPayload } from '../auth/decorators/current-user.decorator';
import { buildPaginatedResult, PaginatedResult } from '../common/dto/pagination.dto';
import { RealtimeService } from '../realtime/realtime.service';

const ACTIVE_RESERVATION_STATUSES = [ReservationStatus.PENDING, ReservationStatus.CONFIRMED];

@Injectable()
export class StationsService {
  constructor(
    @InjectModel(Station.name) private readonly stationModel: Model<StationDocument>,
    @InjectModel(Reservation.name) private readonly reservationModel: Model<ReservationDocument>,
    private readonly realtimeService: RealtimeService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  async create(dto: CreateStationDto, user: JwtPayload): Promise<StationDocument> {
    const managerId = this.resolveManagerId(dto.managerId, user);

    const existing = await this.stationModel.findOne({ code: dto.code.toUpperCase() }).exec();
    if (existing) {
      throw new ConflictException(`Station code '${dto.code}' is already in use.`);
    }

    const station = new this.stationModel({
      code: dto.code.toUpperCase(),
      name: dto.name,
      address: dto.address,
      managerId: new Types.ObjectId(managerId),
      pricePerKwh: dto.pricePerKwh,
      sockets: dto.sockets,
      location: dto.location
        ? { type: 'Point', coordinates: [dto.location.lng, dto.location.lat] }
        : undefined,
    });

    try {
      const saved = await station.save();
      await this.cacheManager.clear();
      return saved;
    } catch (err: any) {
      if (err?.code === 11000) {
        throw new ConflictException(`Station code '${dto.code}' is already in use.`);
      }
      throw err;
    }
  }

  async findAll(
    user: JwtPayload,
    page = 1,
    limit = 20,
  ): Promise<PaginatedResult<StationDocument>> {
    const filter = this.buildScopeFilter(user);
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.stationModel.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }).exec(),
      this.stationModel.countDocuments(filter).exec(),
    ]);

    return buildPaginatedResult(data, total, page, limit);
  }

  async findById(id: string, user: JwtPayload): Promise<StationDocument> {
    const station = await this.stationModel.findOne({ _id: id, deletedAt: null }).exec();
    if (!station) {
      throw new NotFoundException('Station not found.');
    }
    this.assertCanAccess(station, user);
    return station;
  }

  async update(id: string, dto: UpdateStationDto, user: JwtPayload): Promise<StationDocument> {
    const station = await this.findById(id, user);
    const previousStatus = station.status;

    if (dto.name !== undefined) station.name = dto.name;
    if (dto.address !== undefined) station.address = dto.address;
    if (dto.status !== undefined) station.status = dto.status;
    if (dto.pricePerKwh !== undefined) station.pricePerKwh = dto.pricePerKwh;
    if (dto.location !== undefined) {
      station.location = {
        type: 'Point',
        coordinates: [dto.location.lng, dto.location.lat],
      };
    }
    if (dto.sockets !== undefined) {
      station.sockets = dto.sockets as any;
    }

    const saved = await station.save();
    await this.cacheManager.clear();

    if (dto.status !== undefined && dto.status !== previousStatus) {
      this.realtimeService.emitStationStatus({
        stationId: saved._id.toString(),
        status: saved.status,
        timestamp: new Date().toISOString(),
      });
    }

    return saved;
  }

  async softDelete(id: string, user: JwtPayload): Promise<StationDocument> {
    if (user.role !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Only Super Admin can delete stations.');
    }

    const station = await this.stationModel.findOne({ _id: id, deletedAt: null }).exec();
    if (!station) {
      throw new NotFoundException('Station not found.');
    }

    station.deletedAt = new Date();
    station.status = StationStatus.OFFLINE;
    const saved = await station.save();

    // Cascade: cancel all active bookings at this station
    const activeBookings = await this.reservationModel
      .find({
        stationId: station._id,
        status: { $in: ACTIVE_RESERVATION_STATUSES },
      })
      .exec();

    if (activeBookings.length > 0) {
      await this.reservationModel
        .updateMany(
          {
            stationId: station._id,
            status: { $in: ACTIVE_RESERVATION_STATUSES },
          },
          { $set: { status: ReservationStatus.CANCELLED } },
        )
        .exec();

      const now = new Date().toISOString();
      for (const booking of activeBookings) {
        this.realtimeService.emitReservationUpdated({
          reservationId: booking._id.toString(),
          stationId: id,
          status: ReservationStatus.CANCELLED,
          timestamp: now,
        });
      }
    }

    this.realtimeService.emitStationStatus({
      stationId: id,
      status: StationStatus.OFFLINE,
      timestamp: new Date().toISOString(),
    });

    await this.cacheManager.clear();
    return saved;
  }

  async findActiveById(stationId: string): Promise<StationDocument | null> {
    return this.stationModel
      .findOne({
        _id: stationId,
        deletedAt: null,
        status: { $ne: StationStatus.OFFLINE },
      })
      .exec();
  }

  findSocketInStation(station: StationDocument, socketId: string) {
    return station.sockets.find((s) => s._id?.toString() === socketId);
  }

  async findAvailable(page = 1, limit = 20): Promise<PaginatedResult<StationDocument>> {
    const cacheKey = `stations:available:${page}:${limit}`;
    try {
      const cached = await this.cacheManager.get<PaginatedResult<StationDocument>>(cacheKey);
      if (cached) {
        return cached;
      }
    } catch (err) {
      // Ignore cache errors
    }

    const filter = {
      deletedAt: null,
      status: StationStatus.AVAILABLE,
      sockets: {
        $elemMatch: { status: SocketStatus.AVAILABLE },
      },
    };

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.stationModel.find(filter).skip(skip).limit(limit).sort({ name: 1 }).exec(),
      this.stationModel.countDocuments(filter).exec(),
    ]);

    const result = buildPaginatedResult(data, total, page, limit);
    try {
      await this.cacheManager.set(cacheKey, result, 60000); // 60s
    } catch (err) {
      // Ignore cache errors
    }
    return result;
  }

  async findNearby(
    query: NearbyStationsQueryDto,
    page = 1,
    limit = 20,
  ): Promise<PaginatedResult<StationDocument>> {
    const maxDistance = query.maxDistance ?? 10000;
    const cacheKey = `stations:nearby:${query.lat}:${query.lng}:${maxDistance}:${page}:${limit}`;
    try {
      const cached = await this.cacheManager.get<PaginatedResult<StationDocument>>(cacheKey);
      if (cached) {
        return cached;
      }
    } catch (err) {
      // Ignore cache errors
    }

    const filter = {
      deletedAt: null,
      status: { $ne: StationStatus.OFFLINE },
      location: {
        $nearSphere: {
          $geometry: {
            type: 'Point',
            coordinates: [query.lng, query.lat],
          },
          $maxDistance: maxDistance,
        },
      },
    };

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.stationModel.find(filter).skip(skip).limit(limit).exec(),
      this.stationModel.countDocuments({
        deletedAt: null,
        status: { $ne: StationStatus.OFFLINE },
        location: {
          $geoWithin: {
            $centerSphere: [[query.lng, query.lat], maxDistance / 6378100],
          },
        },
      }).exec(),
    ]);

    const result = buildPaginatedResult(data, total, page, limit);
    try {
      await this.cacheManager.set(cacheKey, result, 60000); // 60s
    } catch (err) {
      // Ignore cache errors
    }
    return result;
  }

  async getSchedule(stationId: string, query: ScheduleQueryDto): Promise<StationSchedule> {
    const station = await this.stationModel.findOne({ _id: stationId, deletedAt: null }).exec();
    if (!station) {
      throw new NotFoundException('Station not found.');
    }

    const from = query.from ? new Date(query.from) : new Date();
    const to = query.to
      ? new Date(query.to)
      : new Date(from.getTime() + 7 * 24 * 60 * 60 * 1000);

    if (isNaN(from.getTime()) || isNaN(to.getTime())) {
      throw new BadRequestException('Invalid date format. Use ISO 8601 UTC.');
    }
    if (to.getTime() <= from.getTime()) {
      throw new BadRequestException('`to` must be after `from`.');
    }

    const reservations = await this.reservationModel
      .find({
        stationId: new Types.ObjectId(stationId),
        status: { $in: ACTIVE_RESERVATION_STATUSES },
        startTime: { $lt: to },
        endTime: { $gt: from },
      })
      .sort({ startTime: 1 })
      .exec();

    const socketMap = new Map(
      station.sockets.map((s) => [s._id?.toString(), s.label]),
    );

    const bookedSlots = reservations.map((r) => ({
      socketId: r.socketId.toString(),
      socketLabel: socketMap.get(r.socketId.toString()) ?? 'Unknown',
      startTime: r.startTime,
      endTime: r.endTime,
      status: r.status,
    }));

    return {
      stationId,
      from,
      to,
      bookedSlots,
    };
  }

  async isManagedBy(stationId: string, managerUserId: string): Promise<boolean> {
    const station = await this.stationModel
      .findOne({ _id: stationId, deletedAt: null })
      .exec();
    return station?.managerId.toString() === managerUserId;
  }

  async findStationIdsByManager(managerUserId: string): Promise<Types.ObjectId[]> {
    const stations = await this.stationModel
      .find({ managerId: new Types.ObjectId(managerUserId), deletedAt: null })
      .select('_id')
      .exec();
    return stations.map((s) => s._id as Types.ObjectId);
  }

  private resolveManagerId(managerId: string | undefined, user: JwtPayload): string {
    if (user.role === UserRole.SUPER_ADMIN) {
      if (!managerId) {
        throw new BadRequestException('managerId is required when creating a station as Super Admin.');
      }
      return managerId;
    }
    return user.sub;
  }

  private buildScopeFilter(user: JwtPayload): Record<string, unknown> {
    const base = { deletedAt: null };
    if (user.role === UserRole.SUPER_ADMIN) {
      return base;
    }
    return { ...base, managerId: new Types.ObjectId(user.sub) };
  }

  private assertCanAccess(station: StationDocument, user: JwtPayload): void {
    if (user.role === UserRole.SUPER_ADMIN) {
      return;
    }
    if (station.managerId.toString() !== user.sub) {
      throw new ForbiddenException('You do not have permission to access this station.');
    }
  }
}
