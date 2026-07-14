import { ReportsService } from './reports.service';
import { ReportDateRangeDto, ExportReportDto } from './dto/report-query.dto';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
export declare class ReportsController {
    private readonly reportsService;
    constructor(reportsService: ReportsService);
    getRevenue(user: JwtPayload, query: ReportDateRangeDto): Promise<{
        summary: import("./reports.service").RevenueSummary;
        byStation: import("../common/dto/pagination.dto").PaginatedResult<import("./reports.service").RevenueByStation>;
    }>;
    getEnergy(user: JwtPayload, query: ReportDateRangeDto): Promise<{
        summary: import("./reports.service").EnergySummary;
        byStation: import("../common/dto/pagination.dto").PaginatedResult<import("./reports.service").EnergyByStation>;
    }>;
    getExportMetadata(user: JwtPayload, query: ExportReportDto): Promise<import("./reports.service").ExportMetadata>;
}
