import { Injectable } from '@nestjs/common';
import { RealtimeEvents, stationRoom } from './realtime.events';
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

@Injectable()
export class RealtimeService {
  private gateway: RealtimeGateway | null = null;

  registerGateway(gateway: RealtimeGateway): void {
    this.gateway = gateway;
  }

  emitStationStatus(payload: StationStatusPayload): void {
    this.gateway?.server
      .to(stationRoom(payload.stationId))
      .emit(RealtimeEvents.STATION_STATUS, payload);
  }

  emitSocketPower(payload: SocketPowerPayload): void {
    this.gateway?.server
      .to(stationRoom(payload.stationId))
      .emit(RealtimeEvents.SOCKET_POWER, payload);
  }

  emitReservationUpdated(payload: ReservationUpdatedPayload): void {
    this.gateway?.server
      .to(stationRoom(payload.stationId))
      .emit(RealtimeEvents.RESERVATION_UPDATED, payload);
  }
}
