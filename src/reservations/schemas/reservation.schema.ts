import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ReservationDocument = Reservation & Document;

export enum ReservationStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  CANCELLED = 'cancelled',
  COMPLETED = 'completed',
}

@Schema({ timestamps: true })
export class Reservation {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Station', required: true })
  stationId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true })
  socketId: Types.ObjectId;

  @Prop({ required: true })
  startTime: Date;

  @Prop({ required: true })
  endTime: Date;

  @Prop({ required: true, type: String, enum: ReservationStatus, default: ReservationStatus.CONFIRMED })
  status: ReservationStatus;

  @Prop({ min: 0 })
  estimatedKwh?: number;

  @Prop({ min: 0 })
  actualKwh?: number;

  @Prop({ min: 0 })
  totalCost?: number;

  @Prop({ default: false })
  reminderSent?: boolean;
}

export const ReservationSchema = SchemaFactory.createForClass(Reservation);

ReservationSchema.index({ socketId: 1, status: 1, startTime: 1, endTime: 1 });
ReservationSchema.index({ userId: 1, createdAt: -1 });
ReservationSchema.index({ stationId: 1, startTime: 1 });
