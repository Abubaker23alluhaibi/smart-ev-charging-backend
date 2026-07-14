"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RealtimeModule = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const mongoose_1 = require("@nestjs/mongoose");
const realtime_gateway_1 = require("./realtime.gateway");
const realtime_service_1 = require("./realtime.service");
const power_simulation_service_1 = require("./power-simulation.service");
const reservation_schema_1 = require("../reservations/schemas/reservation.schema");
const station_schema_1 = require("../stations/schemas/station.schema");
const notifications_module_1 = require("../notifications/notifications.module");
let RealtimeModule = class RealtimeModule {
};
exports.RealtimeModule = RealtimeModule;
exports.RealtimeModule = RealtimeModule = __decorate([
    (0, common_1.Module)({
        imports: [
            jwt_1.JwtModule.register({}),
            config_1.ConfigModule,
            mongoose_1.MongooseModule.forFeature([
                { name: reservation_schema_1.Reservation.name, schema: reservation_schema_1.ReservationSchema },
                { name: station_schema_1.Station.name, schema: station_schema_1.StationSchema },
            ]),
            notifications_module_1.NotificationsModule,
        ],
        providers: [realtime_gateway_1.RealtimeGateway, realtime_service_1.RealtimeService, power_simulation_service_1.PowerSimulationService],
        exports: [realtime_service_1.RealtimeService],
    })
], RealtimeModule);
//# sourceMappingURL=realtime.module.js.map