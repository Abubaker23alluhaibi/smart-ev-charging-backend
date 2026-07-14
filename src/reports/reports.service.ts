import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import {
  Reservation,
  ReservationDocument,
  ReservationStatus,
} from '../reservations/schemas/reservation.schema';
import { StationsService } from '../stations/stations.service';
import { JwtPayload } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../users/schemas/user.schema';
import { ReportDateRangeDto, ExportFormat } from './dto/report-query.dto';
import { buildPaginatedResult, PaginatedResult } from '../common/dto/pagination.dto';

const REPORTABLE_STATUSES = [ReservationStatus.CONFIRMED, ReservationStatus.COMPLETED];

export interface RevenueSummary {
  totalRevenue: number;
  totalReservations: number;
  averageRevenue: number;
  currency: string;
}

export interface EnergySummary {
  totalKwh: number;
  totalReservations: number;
  averageKwh: number;
}

export interface RevenueByStation {
  stationId: string;
  stationName: string;
  stationCode: string;
  totalRevenue: number;
  reservationCount: number;
}

export interface EnergyByStation {
  stationId: string;
  stationName: string;
  stationCode: string;
  totalKwh: number;
  reservationCount: number;
}

export interface ExportMetadata {
  format: ExportFormat;
  filename: string;
  generatedAt: string;
  from: string;
  to: string;
  rowCount: number;
  columns: string[];
  note: string;
}

@Injectable()
export class ReportsService {
  constructor(
    @InjectModel(Reservation.name)
    private readonly reservationModel: Model<ReservationDocument>,
    private readonly stationsService: StationsService,
  ) {}

  async getRevenue(
    user: JwtPayload,
    query: ReportDateRangeDto,
  ): Promise<{
    summary: RevenueSummary;
    byStation: PaginatedResult<RevenueByStation>;
  }> {
    const { from, to } = this.resolveDateRange(query);
    const stationFilter = await this.buildStationFilter(user);

    const matchStage: Record<string, unknown> = {
      status: { $in: REPORTABLE_STATUSES },
      startTime: { $gte: from, $lte: to },
      ...stationFilter,
    };

    const summaryAgg = await this.reservationModel.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: { $ifNull: ['$totalCost', 0] } },
          totalReservations: { $sum: 1 },
        },
      },
    ]);

    const totalRevenue = summaryAgg[0]?.totalRevenue ?? 0;
    const totalReservations = summaryAgg[0]?.totalReservations ?? 0;

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const byStationPipeline: PipelineStage[] = [
      { $match: matchStage },
      {
        $group: {
          _id: '$stationId',
          totalRevenue: { $sum: { $ifNull: ['$totalCost', 0] } },
          reservationCount: { $sum: 1 },
        },
      },
      { $sort: { totalRevenue: -1 } },
      {
        $lookup: {
          from: 'stations',
          localField: '_id',
          foreignField: '_id',
          as: 'station',
        },
      },
      { $unwind: { path: '$station', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          stationId: '$_id',
          stationName: '$station.name',
          stationCode: '$station.code',
          totalRevenue: 1,
          reservationCount: 1,
        },
      },
      { $skip: skip },
      { $limit: limit },
    ];

    const countPipeline: PipelineStage[] = [
      { $match: matchStage },
      { $group: { _id: '$stationId' } },
      { $count: 'total' },
    ];

    const [byStation, countResult] = await Promise.all([
      this.reservationModel.aggregate(byStationPipeline),
      this.reservationModel.aggregate(countPipeline),
    ]);

    const total = countResult[0]?.total ?? 0;

    return {
      summary: {
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        totalReservations,
        averageRevenue:
          totalReservations > 0
            ? Math.round((totalRevenue / totalReservations) * 100) / 100
            : 0,
        currency: 'USD',
      },
      byStation: buildPaginatedResult(
        byStation.map((r) => ({
          stationId: r.stationId?.toString(),
          stationName: r.stationName ?? 'Unknown',
          stationCode: r.stationCode ?? 'N/A',
          totalRevenue: Math.round(r.totalRevenue * 100) / 100,
          reservationCount: r.reservationCount,
        })),
        total,
        page,
        limit,
      ),
    };
  }

  async getEnergy(
    user: JwtPayload,
    query: ReportDateRangeDto,
  ): Promise<{
    summary: EnergySummary;
    byStation: PaginatedResult<EnergyByStation>;
  }> {
    const { from, to } = this.resolveDateRange(query);
    const stationFilter = await this.buildStationFilter(user);

    const matchStage: Record<string, unknown> = {
      status: { $in: REPORTABLE_STATUSES },
      startTime: { $gte: from, $lte: to },
      ...stationFilter,
    };

    const summaryAgg = await this.reservationModel.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalKwh: {
            $sum: {
              $ifNull: ['$actualKwh', { $ifNull: ['$estimatedKwh', 0] }],
            },
          },
          totalReservations: { $sum: 1 },
        },
      },
    ]);

    const totalKwh = summaryAgg[0]?.totalKwh ?? 0;
    const totalReservations = summaryAgg[0]?.totalReservations ?? 0;

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const byStationPipeline: PipelineStage[] = [
      { $match: matchStage },
      {
        $group: {
          _id: '$stationId',
          totalKwh: {
            $sum: {
              $ifNull: ['$actualKwh', { $ifNull: ['$estimatedKwh', 0] }],
            },
          },
          reservationCount: { $sum: 1 },
        },
      },
      { $sort: { totalKwh: -1 } },
      {
        $lookup: {
          from: 'stations',
          localField: '_id',
          foreignField: '_id',
          as: 'station',
        },
      },
      { $unwind: { path: '$station', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          stationId: '$_id',
          stationName: '$station.name',
          stationCode: '$station.code',
          totalKwh: 1,
          reservationCount: 1,
        },
      },
      { $skip: skip },
      { $limit: limit },
    ];

    const countPipeline: PipelineStage[] = [
      { $match: matchStage },
      { $group: { _id: '$stationId' } },
      { $count: 'total' },
    ];

    const [byStation, countResult] = await Promise.all([
      this.reservationModel.aggregate(byStationPipeline),
      this.reservationModel.aggregate(countPipeline),
    ]);

    const total = countResult[0]?.total ?? 0;

    return {
      summary: {
        totalKwh: Math.round(totalKwh * 100) / 100,
        totalReservations,
        averageKwh:
          totalReservations > 0
            ? Math.round((totalKwh / totalReservations) * 100) / 100
            : 0,
      },
      byStation: buildPaginatedResult(
        byStation.map((r) => ({
          stationId: r.stationId?.toString(),
          stationName: r.stationName ?? 'Unknown',
          stationCode: r.stationCode ?? 'N/A',
          totalKwh: Math.round(r.totalKwh * 100) / 100,
          reservationCount: r.reservationCount,
        })),
        total,
        page,
        limit,
      ),
    };
  }

  async getExportMetadata(
    user: JwtPayload,
    query: ReportDateRangeDto & { format?: ExportFormat },
  ): Promise<ExportMetadata> {
    const { from, to } = this.resolveDateRange(query);
    const format = query.format ?? ExportFormat.PDF;
    const stationFilter = await this.buildStationFilter(user);

    const count = await this.reservationModel.countDocuments({
      status: { $in: REPORTABLE_STATUSES },
      startTime: { $gte: from, $lte: to },
      ...stationFilter,
    });

    const fromStr = from.toISOString().slice(0, 10);
    const toStr = to.toISOString().slice(0, 10);
    const ext = format === ExportFormat.EXCEL ? 'xlsx' : 'pdf';

    return {
      format,
      filename: `ev-charging-report_${fromStr}_${toStr}.${ext}`,
      generatedAt: new Date().toISOString(),
      from: from.toISOString(),
      to: to.toISOString(),
      rowCount: count,
      columns:
        format === ExportFormat.EXCEL
          ? ['stationCode', 'stationName', 'reservationCount', 'totalRevenue', 'totalKwh']
          : ['summary', 'byStation', 'generatedAt'],
      note:
        'Export metadata for frontend PDF/Excel generation. Use /reports/revenue and /reports/energy data to build the file client-side.',
    };
  }

  private resolveDateRange(query: ReportDateRangeDto): { from: Date; to: Date } {
    const to = query.to ? new Date(query.to) : new Date();
    const from = query.from
      ? new Date(query.from)
      : new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000);

    if (isNaN(from.getTime()) || isNaN(to.getTime())) {
      throw new BadRequestException('Invalid date format. Use ISO 8601 UTC.');
    }
    if (to.getTime() <= from.getTime()) {
      throw new BadRequestException('`to` must be after `from`.');
    }

    return { from, to };
  }

  private async buildStationFilter(
    user: JwtPayload,
  ): Promise<Record<string, unknown>> {
    if (user.role === UserRole.STATION_MANAGER) {
      const stationIds = await this.stationsService.findStationIdsByManager(user.sub);
      return { stationId: { $in: stationIds } };
    }
    return {};
  }
}
