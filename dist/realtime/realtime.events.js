"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stationRoom = exports.RealtimeEvents = exports.REALTIME_NAMESPACE = void 0;
exports.REALTIME_NAMESPACE = '/realtime';
exports.RealtimeEvents = {
    JOIN_STATION: 'join:station',
    STATION_STATUS: 'station:status',
    SOCKET_POWER: 'socket:power',
    RESERVATION_UPDATED: 'reservation:updated',
};
const stationRoom = (stationId) => `station:${stationId}`;
exports.stationRoom = stationRoom;
//# sourceMappingURL=realtime.events.js.map