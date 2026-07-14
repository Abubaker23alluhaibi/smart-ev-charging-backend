export const REALTIME_NAMESPACE = '/realtime';

export const RealtimeEvents = {
  JOIN_STATION: 'join:station',
  STATION_STATUS: 'station:status',
  SOCKET_POWER: 'socket:power',
  RESERVATION_UPDATED: 'reservation:updated',
} as const;

export const stationRoom = (stationId: string) => `station:${stationId}`;
