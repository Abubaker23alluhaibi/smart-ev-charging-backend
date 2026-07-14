import { Injectable, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async create(userData: Partial<User>): Promise<UserDocument> {
    if (!userData.email) {
      throw new BadRequestException('Email is required.');
    }
    const existing = await this.findByEmail(userData.email);
    if (existing) {
      throw new ConflictException('Email already in use.');
    }
    const createdUser = new this.userModel(userData);
    return createdUser.save();
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    if (!email) return null;
    return this.userModel.findOne({ email: email.toLowerCase() }).exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).exec();
  }

  async findByIdWithResetFields(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).select('+passwordResetOtp +passwordResetExpires').exec();
  }

  async findByEmailWithResetFields(email: string): Promise<UserDocument | null> {
    if (!email) return null;
    return this.userModel
      .findOne({ email: email.toLowerCase() })
      .select('+passwordResetOtp +passwordResetExpires')
      .exec();
  }

  async setPasswordResetOtp(userId: string, otp: string, expiresAt: Date): Promise<void> {
    await this.userModel.findByIdAndUpdate(userId, {
      passwordResetOtp: otp,
      passwordResetExpires: expiresAt,
    });
  }

  async clearPasswordResetOtp(userId: string): Promise<void> {
    await this.userModel.findByIdAndUpdate(userId, {
      $unset: { passwordResetOtp: 1, passwordResetExpires: 1 },
    });
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.userModel.findByIdAndUpdate(userId, {
      passwordHash,
      $unset: { passwordResetOtp: 1, passwordResetExpires: 1 },
    });
  }

  async update(id: string, updateData: Partial<User>): Promise<UserDocument | null> {
    return this.userModel
      .findByIdAndUpdate(id, { $set: updateData }, { new: true })
      .exec();
  }

  async updatePushToken(userId: string, token: string, type: 'fcm' | 'expo'): Promise<UserDocument | null> {
    const update = type === 'fcm' ? { fcmToken: token } : { expoPushToken: token };
    return this.userModel.findByIdAndUpdate(userId, { $set: update }, { new: true }).exec();
  }
}
