import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getMessaging, type Message } from 'firebase-admin/messaging';
import { User, UserDocument } from '../users/schemas/user.schema';

@Injectable()
export class NotificationsService implements OnModuleInit {
  private readonly logger = new Logger(NotificationsService.name);
  private isFirebaseMock = true;

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly configService: ConfigService,
  ) {}

  onModuleInit(): void {
    const projectId = this.configService.get<string>('FIREBASE_PROJECT_ID');
    const clientEmail = this.configService.get<string>('FIREBASE_CLIENT_EMAIL');
    let privateKey = this.configService.get<string>('FIREBASE_PRIVATE_KEY');

    if (
      !projectId ||
      !clientEmail ||
      !privateKey ||
      projectId.startsWith('dummy') ||
      projectId === ''
    ) {
      this.logger.warn(
        'Firebase credentials are dummy or missing. Running notifications in LOG-ONLY mock mode.',
      );
      this.isFirebaseMock = true;
      return;
    }

    if (getApps().length > 0) {
      this.logger.log('Firebase Admin SDK already initialized.');
      this.isFirebaseMock = false;
      return;
    }

    try {
      privateKey = privateKey.replace(/\\n/g, '\n');

      initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey,
        }),
      });

      this.logger.log('Firebase Admin SDK initialized successfully.');
      this.isFirebaseMock = false;
    } catch (err) {
      this.logger.error(
        'Failed to initialize Firebase Admin SDK. Falling back to LOG-ONLY mock mode.',
        err instanceof Error ? err.stack : '',
      );
      this.isFirebaseMock = true;
    }
  }

  async sendPushNotification(
    userId: string,
    payload: { title: string; body: string; data?: Record<string, string> },
  ): Promise<void> {
    const user = await this.userModel.findById(userId).exec();
    if (!user) {
      this.logger.warn(`User ${userId} not found for notification.`);
      return;
    }

    let hasSent = false;

    if (user.expoPushToken) {
      try {
        const response = await fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Accept-Encoding': 'gzip, deflate',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            to: user.expoPushToken,
            title: payload.title,
            body: payload.body,
            data: payload.data,
          }),
        });

        const result = await response.json();
        this.logger.log(
          `Expo push notification sent to user ${userId} (${user.email}). Result: ${JSON.stringify(result)}`,
        );
        hasSent = true;
      } catch (err) {
        this.logger.error(
          `Failed to send Expo push notification to user ${userId}: ${
            err instanceof Error ? err.message : err
          }`,
        );
      }
    }

    if (user.fcmToken) {
      if (this.isFirebaseMock) {
        this.logger.log(
          `[MOCK NOTIFICATION] To: ${user.email} (FCM: ${user.fcmToken}) | Title: ${
            payload.title
          } | Body: ${payload.body} | Data: ${JSON.stringify(payload.data)}`,
        );
        hasSent = true;
      } else {
        try {
          const message: Message = {
            token: user.fcmToken,
            notification: {
              title: payload.title,
              body: payload.body,
            },
            data: payload.data,
          };
          const response = await getMessaging().send(message);
          this.logger.log(`FCM push notification sent. Message ID: ${response}`);
          hasSent = true;
        } catch (err) {
          this.logger.error(
            `Failed to send FCM push notification to user ${userId}: ${
              err instanceof Error ? err.message : err
            }`,
          );
        }
      }
    }

    if (!hasSent) {
      this.logger.warn(
        `User ${userId} (${user.email}) has no registered push tokens (FCM or Expo).`,
      );
      this.logger.log(
        `[MOCK NOTIFICATION - NO TOKEN] To: ${user.email} | Title: ${payload.title} | Body: ${payload.body}`,
      );
    }
  }

  getIsFirebaseMock(): boolean {
    return this.isFirebaseMock;
  }
}
