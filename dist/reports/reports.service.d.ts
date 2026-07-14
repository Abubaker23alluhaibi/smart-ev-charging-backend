import { Model } from 'mongoose';
import { ReservationDocument } from '../reservations/schemas/reservation.schema';
import { StationsService } from '../stations/stations.service';
import { JwtPayload } from '../auth/decorators/current-user.decorator';
import { ReportDateRangeDto, ExportFormat } from './dto/report-query.dto';
import { PaginatedResult } from '../common/dto/pagination.dto';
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
export declare class ReportsService {
    private readonly reservationModel;
    private readonly stationsService;
    constructor(reservationModel: Model<ReservationDocument>, stationsService: StationsService);
    getRevenue(user: JwtPayload, query: ReportDateRangeDto): Promise<{
        summary: RevenueSummary;
        byStation: PaginatedResult<RevenueByStation>;
    }>;
    getEnergy(user: JwtPayload, query: ReportDateRangeDto): Promise<{
        summary: EnergySummary;
        byStation: PaginatedResult<EnergyByStation>;
    }>;
    getExportMetadata(user: JwtPayload, query: ReportDateRangeDto & {
        format?: ExportFormat;
    }): Promise<ExportMetadata>;
    private resolveDateRange;
    private buildStationFilter;
}
