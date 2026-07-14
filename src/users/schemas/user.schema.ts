import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type UserDocument = User & Document;

export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  STATION_MANAGER = 'STATION_MANAGER',
  DRIVER = 'DRIVER',
}

export enum ConnectorType {
  TYPE_2 = 'TYPE_2',
  CCS2 = 'CCS2',
}

@Schema({ _id: false })
export class Vehicle {
  @Prop({ required: true })
  make: string;

  @Prop({ required: true })
  model: string;

  @Prop({ required: true, enum: ConnectorType })
  connectorType: ConnectorType;
}

const VehicleSchema = SchemaFactory.createForClass(Vehicle);

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true })
  passwordHash: string;

  @Prop({ required: true, enum: UserRole, default: UserRole.DRIVER })
  role: UserRole;

  @Prop({ required: true, trim: true })
  fullName: string;

  @Prop({ trim: true })
  phone?: string;

  @Prop({ trim: true })
  fcmToken?: string;

  @Prop({ trim: true })
  expoPushToken?: string;

  @Prop({ type: VehicleSchema, required: false })
  vehicle?: Vehicle;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Station' }], default: [] })
  managedStationIds?: Types.ObjectId[];

  @Prop({ select: false })
  passwordResetOtp?: string;

  @Prop({ select: false })
  passwordResetExpires?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);
