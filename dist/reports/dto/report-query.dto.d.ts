import { PaginationQueryDto } from '../../common/dto/pagination.dto';
export declare class ReportDateRangeDto extends PaginationQueryDto {
    from?: string;
    to?: string;
}
export declare enum ExportFormat {
    PDF = "pdf",
    EXCEL = "excel"
}
export declare class ExportReportDto extends ReportDateRangeDto {
    format?: ExportFormat;
}
