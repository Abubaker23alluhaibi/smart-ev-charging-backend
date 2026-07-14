export declare const REALTIME_NAMESPACE = "/realtime";
export declare const RealtimeEvents: {
    readonly JOIN_STATION: "join:station";
    readonly STATION_STATUS: "station:status";
    readonly SOCKET_POWER: "socket:power";
    readonly RESERVATION_UPDATED: "reservation:updated";
};
export declare const stationRoom: (stationId: string) => string;
