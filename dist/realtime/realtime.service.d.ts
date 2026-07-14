import type { RealtimeGateway } from './realtime.gateway';
export interface StationStatusPayload {
    stationId: string;
    status: string;
    timestamp: string;
}
export interface SocketPowerPayload {
    stationId: string;
    socketId: string;
    kW: number;
    soc: number;
    timestamp: string;
}
export interface ReservationUpdatedPayload {
    reservationId: string;
    stationId: string;
    status: string;
    timestamp: string;
}
export declare class RealtimeService {
    private gateway;
    registerGateway(gateway: RealtimeGateway): void;
    emitStationStatus(payload: StationStatusPayload): void;
    emitSocketPower(payload: SocketPowerPayload): void;
    emitReservationUpdated(payload: ReservationUpdatedPayload): void;
}
