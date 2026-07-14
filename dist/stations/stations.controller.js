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
exports.StationsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const stations_service_1 = require("./stations.service");
const create_station_dto_1 = require("./dto/create-station.dto");
const update_station_dto_1 = require("./dto/update-station.dto");
const nearby_stations_dto_1 = require("./dto/nearby-stations.dto");
const schedule_query_dto_1 = require("./dto/schedule-query.dto");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../auth/guards/roles.guard");
const roles_decorator_1 = require("../auth/decorators/roles.decorator");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const user_schema_1 = require("../users/schemas/user.schema");
const pagination_dto_1 = require("../common/dto/pagination.dto");
let StationsController = class StationsController {
    stationsService;
    constructor(stationsService) {
        this.stationsService = stationsService;
    }
    findAll(user, query) {
        return this.stationsService.findAll(user, query.page, query.limit);
    }
    create(dto, user) {
        return this.stationsService.create(dto, user);
    }
    findAvailable(query) {
        return this.stationsService.findAvailable(query.page, query.limit);
    }
    findNearby(query) {
        return this.stationsService.findNearby(query, query.page, query.limit);
    }
    getSchedule(id, query) {
        return this.stationsService.getSchedule(id, query);
    }
    findOne(id, user) {
        return this.stationsService.findById(id, user);
    }
    update(id, dto, user) {
        return this.stationsService.update(id, dto, user);
    }
    remove(id, user) {
        return this.stationsService.softDelete(id, user);
    }
};
exports.StationsController = StationsController;
__decorate([
    (0, common_1.Get)(),
    (0, roles_decorator_1.Roles)(user_schema_1.UserRole.SUPER_ADMIN, user_schema_1.UserRole.STATION_MANAGER),
    (0, swagger_1.ApiOperation)({ summary: 'List stations (admin, paginated)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Paginated list of stations.' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, pagination_dto_1.PaginationQueryDto]),
    __metadata("design:returntype", void 0)
], StationsController.prototype, "findAll", null);
__decorate([
    (0, common_1.Post)(),
    (0, roles_decorator_1.Roles)(user_schema_1.UserRole.SUPER_ADMIN, user_schema_1.UserRole.STATION_MANAGER),
    (0, swagger_1.ApiOperation)({ summary: 'Create a new charging station' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Station created.' }),
    (0, swagger_1.ApiResponse)({ status: 409, description: 'Station code already exists.' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_station_dto_1.CreateStationDto, Object]),
    __metadata("design:returntype", void 0)
], StationsController.prototype, "create", null);
__decorate([
    (0, common_1.Get)('available'),
    (0, roles_decorator_1.Roles)(user_schema_1.UserRole.DRIVER),
    (0, swagger_1.ApiOperation)({ summary: 'List stations with available sockets (driver)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Paginated available stations.' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [pagination_dto_1.PaginationQueryDto]),
    __metadata("design:returntype", void 0)
], StationsController.prototype, "findAvailable", null);
__decorate([
    (0, common_1.Get)('nearby'),
    (0, roles_decorator_1.Roles)(user_schema_1.UserRole.DRIVER),
    (0, swagger_1.ApiOperation)({ summary: 'Find nearby stations by GPS coordinates' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Paginated nearby stations.' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [nearby_stations_dto_1.NearbyStationsQueryDto]),
    __metadata("design:returntype", void 0)
], StationsController.prototype, "findNearby", null);
__decorate([
    (0, common_1.Get)(':id/schedule'),
    (0, roles_decorator_1.Roles)(user_schema_1.UserRole.DRIVER),
    (0, swagger_1.ApiOperation)({ summary: 'Get booked time slots for scheduler UI' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Station not found.' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, schedule_query_dto_1.ScheduleQueryDto]),
    __metadata("design:returntype", void 0)
], StationsController.prototype, "getSchedule", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, roles_decorator_1.Roles)(user_schema_1.UserRole.SUPER_ADMIN, user_schema_1.UserRole.STATION_MANAGER),
    (0, swagger_1.ApiOperation)({ summary: 'Get station details' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Station not found.' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], StationsController.prototype, "findOne", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, roles_decorator_1.Roles)(user_schema_1.UserRole.SUPER_ADMIN, user_schema_1.UserRole.STATION_MANAGER),
    (0, swagger_1.ApiOperation)({ summary: 'Update station' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_station_dto_1.UpdateStationDto, Object]),
    __metadata("design:returntype", void 0)
], StationsController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, roles_decorator_1.Roles)(user_schema_1.UserRole.SUPER_ADMIN),
    (0, swagger_1.ApiOperation)({ summary: 'Soft delete station (Super Admin only)' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Forbidden for non-admin.' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], StationsController.prototype, "remove", null);
exports.StationsController = StationsController = __decorate([
    (0, swagger_1.ApiTags)('Stations'),
    (0, swagger_1.ApiBearerAuth)('JWT-auth'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, common_1.Controller)('stations'),
    __metadata("design:paramtypes", [stations_service_1.StationsService])
], StationsController);
//# sourceMappingURL=stations.controller.js.map