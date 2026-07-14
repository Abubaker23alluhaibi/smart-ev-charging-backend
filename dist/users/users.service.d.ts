import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';
export declare class UsersService {
    private readonly userModel;
    constructor(userModel: Model<UserDocument>);
    create(userData: Partial<User>): Promise<UserDocument>;
    findByEmail(email: string): Promise<UserDocument | null>;
    findById(id: string): Promise<UserDocument | null>;
    findByIdWithResetFields(id: string): Promise<UserDocument | null>;
    findByEmailWithResetFields(email: string): Promise<UserDocument | null>;
    setPasswordResetOtp(userId: string, otp: string, expiresAt: Date): Promise<void>;
    clearPasswordResetOtp(userId: string): Promise<void>;
    updatePassword(userId: string, passwordHash: string): Promise<void>;
    update(id: string, updateData: Partial<User>): Promise<UserDocument | null>;
    updatePushToken(userId: string, token: string, type: 'fcm' | 'expo'): Promise<UserDocument | null>;
}
