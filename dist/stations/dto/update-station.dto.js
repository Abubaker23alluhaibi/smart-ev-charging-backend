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
exports.UpdateStationDto = void 0;
const class_validator_1 = require("class-validator");
const class_transformer_1 = require("class-transformer");
const swagger_1 = require("@nestjs/swagger");
const station_schema_1 = require("../schemas/station.schema");
const create_station_dto_1 = require("./create-station.dto");
class UpdateStationDto {
    name;
    address;
    status;
    pricePerKwh;
    location;
    sockets;
}
exports.UpdateStationDto = UpdateStationDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Downtown Charging Hub' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], UpdateStationDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '123 Main Street, Baghdad' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], UpdateStationDto.prototype, "address", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: station_schema_1.StationStatus }),
    (0, class_validator_1.IsEnum)(station_schema_1.StationStatus),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], UpdateStationDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 0.35 }),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0.01),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Number)
], UpdateStationDto.prototype, "pricePerKwh", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ type: () => create_station_dto_1.LocationDto }),
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => create_station_dto_1.LocationDto),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", create_station_dto_1.LocationDto)
], UpdateStationDto.prototype, "location", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ type: [create_station_dto_1.SocketDto] }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => create_station_dto_1.SocketDto),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Array)
], UpdateStationDto.prototype, "sockets", void 0);
//# sourceMappingURL=update-station.dto.js.map