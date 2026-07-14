import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ConnectorType } from '../../users/schemas/user.schema';

export type StationDocument = Station & Document;

export enum StationStatus {
  AVAILABLE = 'available',
  MAINTENANCE = 'maintenance',
  OFFLINE = 'offline',
}

export enum SocketStatus {
  AVAILABLE = 'available',
  BUSY = 'busy',
  MAINTENANCE = 'maintenance',
}

@Schema({ _id: true })
export class Socket {
  _id?: Types.ObjectId;

  @Prop({ required: true, trim: true })
  label: string;

  @Prop({ required: true, type: String, enum: ConnectorType })
  type: ConnectorType;

  @Prop({ required: true, min: 0 })
  maxPowerKw: number;

  @Prop({ required: true, type: String, enum: SocketStatus, default: SocketStatus.AVAILABLE })
  status: SocketStatus;
}

const SocketSchema = SchemaFactory.createForClass(Socket);

@Schema({ timestamps: true })
export class Station {
  @Prop({ required: true, trim: true, uppercase: true })
  code: string;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, trim: true })
  address: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  managerId: Types.ObjectId;

  @Prop({ required: true, type: String, enum: StationStatus, default: StationStatus.AVAILABLE })
  status: StationStatus;

  @Prop({ required: true, min: 0.01 })
  pricePerKwh: number;

  @Prop({
    type: {
      type: String,
      enum: ['Point'],
    },
    coordinates: {
      type: [Number],
    },
  })
  location?: {
    type: 'Point';
    coordinates: [number, number];
  };

  @Prop({ type: [SocketSchema], default: [] })
  sockets: Socket[];

  @Prop({ type: Date, default: null })
  deletedAt?: Date | null;
}

export const StationSchema = SchemaFactory.createForClass(Station);

StationSchema.index({ code: 1 }, { unique: true });
StationSchema.index({ managerId: 1 });
StationSchema.index({ location: '2dsphere' });
StationSchema.index({ deletedAt: 1 });
