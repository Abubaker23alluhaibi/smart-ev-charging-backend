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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportsService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const reservation_schema_1 = require("../reservations/schemas/reservation.schema");
const stations_service_1 = require("../stations/stations.service");
const user_schema_1 = require("../users/schemas/user.schema");
const report_query_dto_1 = require("./dto/report-query.dto");
const pagination_dto_1 = require("../common/dto/pagination.dto");
const REPORTABLE_STATUSES = [reservation_schema_1.ReservationStatus.CONFIRMED, reservation_schema_1.ReservationStatus.COMPLETED];
let ReportsService = class ReportsService {
    reservationModel;
    stationsService;
    constructor(reservationModel, stationsService) {
        this.reservationModel = reservationModel;
        this.stationsService = stationsService;
    }
    async getRevenue(user, query) {
        const { from, to } = this.resolveDateRange(query);
        const stationFilter = await this.buildStationFilter(user);
        const matchStage = {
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
        const byStationPipeline = [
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
        const countPipeline = [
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
                averageRevenue: totalReservations > 0
                    ? Math.round((totalRevenue / totalReservations) * 100) / 100
                    : 0,
                currency: 'USD',
            },
            byStation: (0, pagination_dto_1.buildPaginatedResult)(byStation.map((r) => ({
                stationId: r.stationId?.toString(),
                stationName: r.stationName ?? 'Unknown',
                stationCode: r.stationCode ?? 'N/A',
                totalRevenue: Math.round(r.totalRevenue * 100) / 100,
                reservationCount: r.reservationCount,
            })), total, page, limit),
        };
    }
    async getEnergy(user, query) {
        const { from, to } = this.resolveDateRange(query);
        const stationFilter = await this.buildStationFilter(user);
        const matchStage = {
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
        const byStationPipeline = [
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
        const countPipeline = [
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
                averageKwh: totalReservations > 0
                    ? Math.round((totalKwh / totalReservations) * 100) / 100
                    : 0,
            },
            byStation: (0, pagination_dto_1.buildPaginatedResult)(byStation.map((r) => ({
                stationId: r.stationId?.toString(),
                stationName: r.stationName ?? 'Unknown',
                stationCode: r.stationCode ?? 'N/A',
                totalKwh: Math.round(r.totalKwh * 100) / 100,
                reservationCount: r.reservationCount,
            })), total, page, limit),
        };
    }
    async getExportMetadata(user, query) {
        const { from, to } = this.resolveDateRange(query);
        const format = query.format ?? report_query_dto_1.ExportFormat.PDF;
        const stationFilter = await this.buildStationFilter(user);
        const count = await this.reservationModel.countDocuments({
            status: { $in: REPORTABLE_STATUSES },
            startTime: { $gte: from, $lte: to },
            ...stationFilter,
        });
        const fromStr = from.toISOString().slice(0, 10);
        const toStr = to.toISOString().slice(0, 10);
        const ext = format === report_query_dto_1.ExportFormat.EXCEL ? 'xlsx' : 'pdf';
        return {
            format,
            filename: `ev-charging-report_${fromStr}_${toStr}.${ext}`,
            generatedAt: new Date().toISOString(),
            from: from.toISOString(),
            to: to.toISOString(),
            rowCount: count,
            columns: format === report_query_dto_1.ExportFormat.EXCEL
                ? ['stationCode', 'stationName', 'reservationCount', 'totalRevenue', 'totalKwh']
                : ['summary', 'byStation', 'generatedAt'],
            note: 'Export metadata for frontend PDF/Excel generation. Use /reports/revenue and /reports/energy data to build the file client-side.',
        };
    }
    resolveDateRange(query) {
        const to = query.to ? new Date(query.to) : new Date();
        const from = query.from
            ? new Date(query.from)
            : new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000);
        if (isNaN(from.getTime()) || isNaN(to.getTime())) {
            throw new common_1.BadRequestException('Invalid date format. Use ISO 8601 UTC.');
        }
        if (to.getTime() <= from.getTime()) {
            throw new common_1.BadRequestException('`to` must be after `from`.');
        }
        return { from, to };
    }
    async buildStationFilter(user) {
        if (user.role === user_schema_1.UserRole.STATION_MANAGER) {
            const stationIds = await this.stationsService.findStationIdsByManager(user.sub);
            return { stationId: { $in: stationIds } };
        }
        return {};
    }
};
exports.ReportsService = ReportsService;
exports.ReportsService = ReportsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(reservation_schema_1.Reservation.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        stations_service_1.StationsService])
], ReportsService);
//# sourceMappingURL=reports.service.js.map