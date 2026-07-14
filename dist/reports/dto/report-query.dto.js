"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExportReportDto = exports.ExportFormat = exports.ReportDateRangeDto = void 0;
const class_validator_1 = require("class-validator");
const swagger_1 = require("@nestjs/swagger");
const pagination_dto_1 = require("../../common/dto/pagination.dto");
class ReportDateRangeDto extends pagination_dto_1.PaginationQueryDto {
    from;
    to;
}
exports.ReportDateRangeDto = ReportDateRangeDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '2026-07-01T00:00:00.000Z', description: 'Start date (UTC ISO 8601)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], ReportDateRangeDto.prototype, "from", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '2026-07-31T23:59:59.999Z', description: 'End date (UTC ISO 8601)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], ReportDateRangeDto.prototype, "to", void 0);
var ExportFormat;
(function (ExportFormat) {
    ExportFormat["PDF"] = "pdf";
    ExportFormat["EXCEL"] = "excel";
})(ExportFormat || (exports.ExportFormat = ExportFormat = {}));
class ExportReportDto extends ReportDateRangeDto {
    format = ExportFormat.PDF;
}
exports.ExportReportDto = ExportReportDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: ExportFormat, default: ExportFormat.PDF }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(ExportFormat),
    __metadata("design:type", String)
], ExportReportDto.prototype, "format", void 0);
//# sourceMappingURL=report-query.dto.js.map