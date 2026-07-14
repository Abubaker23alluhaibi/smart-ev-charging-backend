import { OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Model } from 'mongoose';
import { UserDocument } from '../users/schemas/user.schema';
export declare class NotificationsService implements OnModuleInit {
    private readonly userModel;
    private readonly configService;
    private readonly logger;
    private isFirebaseMock;
    constructor(userModel: Model<UserDocument>, configService: ConfigService);
    onModuleInit(): void;
    sendPushNotification(userId: string, payload: {
        title: string;
        body: string;
        data?: Record<string, string>;
    }): Promise<void>;
    getIsFirebaseMock(): boolean;
}
