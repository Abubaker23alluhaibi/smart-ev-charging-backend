import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Reservation,
  ReservationDocument,
  ReservationStatus,
} from '../reservations/schemas/reservation.schema';
import { Station, StationDocument } from '../stations/schemas/station.schema';
import { RealtimeService } from './realtime.service';
import { NotificationsService } from '../notifications/notifications.service';

interface ActiveSession {
  reservationId: string;
  stationId: string;
  socketId: string;
  maxPowerKw: number;
  startTime: Date;
  endTime: Date;
  soc: number;
}

@Injectable()
export class PowerSimulationService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PowerSimulationService.name);
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private readonly sessions = new Map<string, ActiveSession>();

  constructor(
    @InjectModel(Reservation.name)
    private readonly reservationModel: Model<ReservationDocument>,
    @InjectModel(Station.name)
    private readonly stationModel: Model<StationDocument>,
    private readonly realtimeService: RealtimeService,
    private readonly notificationsService: NotificationsService,
  ) {}

  onModuleInit(): void {
    const enabled = process.env.POWER_SIMULATION_ENABLED !== 'false';
    if (!enabled) {
      this.logger.log('Power simulation disabled.');
      return;
    }

    this.intervalId = setInterval(() => this.tick(), 5000);
    this.logger.log('Power simulation started (5s interval).');
  }

  onModuleDestroy(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }

  private async tick(): Promise<void> {
    const now = new Date();
    const activeReservations = await this.reservationModel
      .find({
        status: ReservationStatus.CONFIRMED,
        startTime: { $lte: now },
        endTime: { $gt: now },
      })
      .exec();

    const activeIds = new Set(activeReservations.map((r) => r._id.toString()));

    for (const key of this.sessions.keys()) {
      if (!activeIds.has(key)) {
        this.sessions.delete(key);
      }
    }

    for (const reservation of activeReservations) {
      const reservationId = reservation._id.toString();
      const station = await this.stationModel.findById(reservation.stationId).exec();
      if (!station) continue;

      const socket = station.sockets.find((s) => {
        const id = s._id?.toString?.() ?? String(s._id);
        return id === reservation.socketId.toString();
      });
      if (!socket) {
        this.logger.warn(
          `Socket ${reservation.socketId} not found on station ${reservation.stationId}`,
        );
        continue;
      }

      let session = this.sessions.get(reservationId);
      if (!session) {
        session = {
          reservationId,
          stationId: reservation.stationId.toString(),
          socketId: reservation.socketId.toString(),
          maxPowerKw: socket.maxPowerKw,
          startTime: reservation.startTime,
          endTime: reservation.endTime,
          soc: 20,
        };
        this.sessions.set(reservationId, session);
      }

      const elapsed = now.getTime() - session.startTime.getTime();
      const total = session.endTime.getTime() - session.startTime.getTime();
      const progress = Math.min(elapsed / Math.max(total, 1), 1);
      // Deterministic SoC: full charge as progress approaches end of window
      session.soc = Math.min(20 + progress * 80, 100);

      const baseKw = session.maxPowerKw * (0.7 + Math.random() * 0.25);
      const kW = Math.round(baseKw * 10) / 10;

      this.realtimeService.emitSocketPower({
        stationId: session.stationId,
        socketId: session.socketId,
        kW,
        soc: Math.round(session.soc * 10) / 10,
        timestamp: now.toISOString(),
      });

      // Complete near the end of the booking window (stable for demos + e2e)
      if (progress >= 0.95 || session.soc >= 98) {
        session.soc = 100;
        await this.reservationModel.findByIdAndUpdate(reservationId, {
          status: ReservationStatus.COMPLETED,
          actualKwh: reservation.estimatedKwh,
        });
        this.realtimeService.emitReservationUpdated({
          reservationId,
          stationId: session.stationId,
          status: ReservationStatus.COMPLETED,
          timestamp: now.toISOString(),
        });
        await this.notificationsService.sendPushNotification(
          reservation.userId.toString(),
          {
            title: 'Charging Completed',
            body: `Your charging session has completed successfully. Actual energy: ${reservation.estimatedKwh || 0} kWh.`,
            data: {
              reservationId,
              stationId: session.stationId,
              socketId: session.socketId,
              status: ReservationStatus.COMPLETED,
            },
          },
        );
        this.sessions.delete(reservationId);
      }
    }
  }
}
