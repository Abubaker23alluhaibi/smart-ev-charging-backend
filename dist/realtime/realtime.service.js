"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RealtimeService = void 0;
const common_1 = require("@nestjs/common");
const realtime_events_1 = require("./realtime.events");
let RealtimeService = class RealtimeService {
    gateway = null;
    registerGateway(gateway) {
        this.gateway = gateway;
    }
    emitStationStatus(payload) {
        this.gateway?.server
            .to((0, realtime_events_1.stationRoom)(payload.stationId))
            .emit(realtime_events_1.RealtimeEvents.STATION_STATUS, payload);
    }
    emitSocketPower(payload) {
        this.gateway?.server
            .to((0, realtime_events_1.stationRoom)(payload.stationId))
            .emit(realtime_events_1.RealtimeEvents.SOCKET_POWER, payload);
    }
    emitReservationUpdated(payload) {
        this.gateway?.server
            .to((0, realtime_events_1.stationRoom)(payload.stationId))
            .emit(realtime_events_1.RealtimeEvents.RESERVATION_UPDATED, payload);
    }
};
exports.RealtimeService = RealtimeService;
exports.RealtimeService = RealtimeService = __decorate([
    (0, common_1.Injectable)()
], RealtimeService);
//# sourceMappingURL=realtime.service.js.map