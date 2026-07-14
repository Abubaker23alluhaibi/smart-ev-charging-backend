import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import {
  Reservation,
  ReservationDocument,
  ReservationStatus,
} from './schemas/reservation.schema';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { StationsService } from '../stations/stations.service';
import { SocketStatus, StationStatus } from '../stations/schemas/station.schema';
import { UserRole } from '../users/schemas/user.schema';
import { JwtPayload } from '../auth/decorators/current-user.decorator';
import { buildPaginatedResult, PaginatedResult } from '../common/dto/pagination.dto';
import { RealtimeService } from '../realtime/realtime.service';

const MIN_DURATION_MS = 30 * 60 * 1000;
const MAX_DURATION_MS = 4 * 60 * 60 * 1000;
const ACTIVE_STATUSES = [ReservationStatus.PENDING, ReservationStatus.CONFIRMED];

@Injectable()
export class ReservationsService {
  constructor(
    @InjectModel(Reservation.name)
    private readonly reservationModel: Model<ReservationDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly stationsService: StationsService,
    private readonly realtimeService: RealtimeService,
  ) {}

  async create(dto: CreateReservationDto, user: JwtPayload): Promise<ReservationDocument> {
    const startTime = new Date(dto.startTime);
    const endTime = new Date(dto.endTime);

    this.validateTimeRange(startTime, endTime);

    const station = await this.stationsService.findActiveById(dto.stationId);
    if (!station) {
      throw new BadRequestException('Station is not available.');
    }

    const socket = this.stationsService.findSocketInStation(station, dto.socketId);
    if (!socket) {
      throw new BadRequestException('Socket not found in this station.');
    }
    if (socket.status === SocketStatus.MAINTENANCE || station.status === StationStatus.MAINTENANCE) {
      throw new BadRequestException('Socket or station is under maintenance.');
    }
    if (socket.status === SocketStatus.BUSY) {
      throw new BadRequestException('Socket is currently busy.');
    }

    const durationMs = endTime.getTime() - startTime.getTime();
    const estimatedKwh = (socket.maxPowerKw * durationMs) / (60 * 60 * 1000);
    const totalCost = estimatedKwh * station.pricePerKwh;

    const reservationData = {
      userId: new Types.ObjectId(user.sub),
      stationId: new Types.ObjectId(dto.stationId),
      socketId: new Types.ObjectId(dto.socketId),
      startTime,
      endTime,
      status: ReservationStatus.CONFIRMED,
      estimatedKwh: Math.round(estimatedKwh * 100) / 100,
      totalCost: Math.round(totalCost * 100) / 100,
    };

    const session = await this.connection.startSession();
    try {
      let createdDoc: ReservationDocument | undefined;

      await session.withTransaction(async () => {
        const conflict = await this.reservationModel
          .findOne({
            socketId: new Types.ObjectId(dto.socketId),
            status: { $in: ACTIVE_STATUSES },
            startTime: { $lt: endTime },
            endTime: { $gt: startTime },
          })
          .session(session)
          .exec();

        if (conflict) {
          throw new ConflictException('This time slot is already booked.');
        }

        const activeStation = await this.stationsService.findActiveById(dto.stationId);
        if (!activeStation) {
          throw new BadRequestException('Socket or station is not active.');
        }

        const [doc] = await this.reservationModel.create([reservationData], { session });
        createdDoc = doc;
      });

      if (!createdDoc) {
        throw new BadRequestException('Failed to create reservation.');
      }

      this.realtimeService.emitReservationUpdated({
        reservationId: createdDoc._id.toString(),
        stationId: dto.stationId,
        status: createdDoc.status,
        timestamp: new Date().toISOString(),
      });

      return createdDoc;
    } finally {
      await session.endSession();
    }
  }

  async findAll(
    user: JwtPayload,
    page = 1,
    limit = 20,
  ): Promise<PaginatedResult<ReservationDocument>> {
    const filter = await this.buildListFilter(user);

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.reservationModel.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }).exec(),
      this.reservationModel.countDocuments(filter).exec(),
    ]);

    return buildPaginatedResult(data, total, page, limit);
  }

  async findMine(
    user: JwtPayload,
    page = 1,
    limit = 20,
  ): Promise<PaginatedResult<ReservationDocument>> {
    const skip = (page - 1) * limit;
    const filter = { userId: new Types.ObjectId(user.sub) };

    const [data, total] = await Promise.all([
      this.reservationModel.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }).exec(),
      this.reservationModel.countDocuments(filter).exec(),
    ]);

    return buildPaginatedResult(data, total, page, limit);
  }

  async findById(id: string, user: JwtPayload): Promise<ReservationDocument> {
    const reservation = await this.reservationModel.findById(id).exec();
    if (!reservation) {
      throw new NotFoundException('Reservation not found.');
    }

    if (user.role === UserRole.DRIVER && reservation.userId.toString() !== user.sub) {
      throw new ForbiddenException('You do not have permission to view this reservation.');
    }

    if (user.role === UserRole.STATION_MANAGER) {
      const isManager = await this.stationsService.isManagedBy(
        reservation.stationId.toString(),
        user.sub,
      );
      if (!isManager) {
        throw new ForbiddenException('You do not have permission to view this reservation.');
      }
    }

    return reservation;
  }

  async cancel(id: string, user: JwtPayload): Promise<ReservationDocument> {
    const reservation = await this.reservationModel.findById(id).exec();
    if (!reservation) {
      throw new NotFoundException('Reservation not found.');
    }

    await this.assertCanModify(reservation, user);

    if (
      reservation.status === ReservationStatus.CANCELLED ||
      reservation.status === ReservationStatus.COMPLETED
    ) {
      throw new BadRequestException(`Cannot cancel a reservation with status '${reservation.status}'.`);
    }

    reservation.status = ReservationStatus.CANCELLED;
    const saved = await reservation.save();

    this.realtimeService.emitReservationUpdated({
      reservationId: saved._id.toString(),
      stationId: saved.stationId.toString(),
      status: saved.status,
      timestamp: new Date().toISOString(),
    });

    return saved;
  }

  private async assertCanModify(
    reservation: ReservationDocument,
    user: JwtPayload,
  ): Promise<void> {
    if (user.role === UserRole.SUPER_ADMIN) {
      return;
    }

    if (user.role === UserRole.DRIVER) {
      if (reservation.userId.toString() !== user.sub) {
        throw new ForbiddenException('You do not have permission to cancel this reservation.');
      }
      return;
    }

    if (user.role === UserRole.STATION_MANAGER) {
      const isManager = await this.stationsService.isManagedBy(
        reservation.stationId.toString(),
        user.sub,
      );
      if (!isManager) {
        throw new ForbiddenException('You do not have permission to cancel this reservation.');
      }
      return;
    }

    throw new ForbiddenException('You do not have permission to cancel this reservation.');
  }

  private async buildListFilter(user: JwtPayload): Promise<Record<string, unknown>> {
    if (user.role === UserRole.DRIVER) {
      return { userId: new Types.ObjectId(user.sub) };
    }

    if (user.role === UserRole.STATION_MANAGER) {
      const stations = await this.stationsService.findStationIdsByManager(user.sub);
      return { stationId: { $in: stations } };
    }

    return {};
  }

  private validateTimeRange(startTime: Date, endTime: Date): void {
    if (isNaN(startTime.getTime()) || isNaN(endTime.getTime())) {
      throw new BadRequestException('Invalid date format. Use ISO 8601 UTC.');
    }

    const now = Date.now() - 60 * 1000;
    if (startTime.getTime() < now) {
      throw new BadRequestException('startTime must not be in the past.');
    }
    if (endTime.getTime() <= startTime.getTime()) {
      throw new BadRequestException('endTime must be after startTime.');
    }

    const durationMs = endTime.getTime() - startTime.getTime();
    if (durationMs < MIN_DURATION_MS) {
      throw new BadRequestException('Minimum booking duration is 30 minutes.');
    }
    if (durationMs > MAX_DURATION_MS) {
      throw new BadRequestException('Maximum booking duration is 4 hours.');
    }
  }
}
