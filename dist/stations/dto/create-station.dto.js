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
exports.CreateStationDto = exports.LocationDto = exports.SocketDto = void 0;
const class_validator_1 = require("class-validator");
const class_transformer_1 = require("class-transformer");
const swagger_1 = require("@nestjs/swagger");
const user_schema_1 = require("../../users/schemas/user.schema");
const station_schema_1 = require("../schemas/station.schema");
class SocketDto {
    label;
    type;
    maxPowerKw;
    status;
}
exports.SocketDto = SocketDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Socket A' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], SocketDto.prototype, "label", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: user_schema_1.ConnectorType, example: user_schema_1.ConnectorType.CCS2 }),
    (0, class_validator_1.IsEnum)(user_schema_1.ConnectorType),
    __metadata("design:type", String)
], SocketDto.prototype, "type", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 50, description: 'Maximum power in kW' }),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], SocketDto.prototype, "maxPowerKw", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: station_schema_1.SocketStatus, default: station_schema_1.SocketStatus.AVAILABLE }),
    (0, class_validator_1.IsEnum)(station_schema_1.SocketStatus),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], SocketDto.prototype, "status", void 0);
class LocationDto {
    lng;
    lat;
}
exports.LocationDto = LocationDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 44.3661, description: 'Longitude (-180 to 180)' }),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(-180),
    (0, class_validator_1.Max)(180),
    __metadata("design:type", Number)
], LocationDto.prototype, "lng", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 33.3152, description: 'Latitude (-90 to 90)' }),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(-90),
    (0, class_validator_1.Max)(90),
    __metadata("design:type", Number)
], LocationDto.prototype, "lat", void 0);
class CreateStationDto {
    code;
    name;
    address;
    managerId;
    pricePerKwh;
    location;
    sockets;
}
exports.CreateStationDto = CreateStationDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'STN-001', description: 'Unique station code' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateStationDto.prototype, "code", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Downtown Charging Hub' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateStationDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '123 Main Street, Baghdad' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateStationDto.prototype, "address", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Manager user ID (SUPER_ADMIN only)' }),
    (0, class_validator_1.IsMongoId)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateStationDto.prototype, "managerId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 0.35, description: 'Price per kWh (must be > 0)' }),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0.01),
    __metadata("design:type", Number)
], CreateStationDto.prototype, "pricePerKwh", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ type: () => LocationDto }),
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => LocationDto),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", LocationDto)
], CreateStationDto.prototype, "location", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [SocketDto], description: 'At least one charging socket' }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => SocketDto),
    __metadata("design:type", Array)
], CreateStationDto.prototype, "sockets", void 0);
//# sourceMappingURL=create-station.dto.js.map