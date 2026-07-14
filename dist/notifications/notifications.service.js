"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var NotificationsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationsService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const app_1 = require("firebase-admin/app");
const messaging_1 = require("firebase-admin/messaging");
const user_schema_1 = require("../users/schemas/user.schema");
let NotificationsService = NotificationsService_1 = class NotificationsService {
    userModel;
    configService;
    logger = new common_1.Logger(NotificationsService_1.name);
    isFirebaseMock = true;
    constructor(userModel, configService) {
        this.userModel = userModel;
        this.configService = configService;
    }
    onModuleInit() {
        const projectId = this.configService.get('FIREBASE_PROJECT_ID');
        const clientEmail = this.configService.get('FIREBASE_CLIENT_EMAIL');
        let privateKey = this.configService.get('FIREBASE_PRIVATE_KEY');
        if (!projectId ||
            !clientEmail ||
            !privateKey ||
            projectId.startsWith('dummy') ||
            projectId === '') {
            this.logger.warn('Firebase credentials are dummy or missing. Running notifications in LOG-ONLY mock mode.');
            this.isFirebaseMock = true;
            return;
        }
        if ((0, app_1.getApps)().length > 0) {
            this.logger.log('Firebase Admin SDK already initialized.');
            this.isFirebaseMock = false;
            return;
        }
        try {
            privateKey = privateKey.replace(/\\n/g, '\n');
            (0, app_1.initializeApp)({
                credential: (0, app_1.cert)({
                    projectId,
                    clientEmail,
                    privateKey,
                }),
            });
            this.logger.log('Firebase Admin SDK initialized successfully.');
            this.isFirebaseMock = false;
        }
        catch (err) {
            this.logger.error('Failed to initialize Firebase Admin SDK. Falling back to LOG-ONLY mock mode.', err instanceof Error ? err.stack : '');
            this.isFirebaseMock = true;
        }
    }
    async sendPushNotification(userId, payload) {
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
                this.logger.log(`Expo push notification sent to user ${userId} (${user.email}). Result: ${JSON.stringify(result)}`);
                hasSent = true;
            }
            catch (err) {
                this.logger.error(`Failed to send Expo push notification to user ${userId}: ${err instanceof Error ? err.message : err}`);
            }
        }
        if (user.fcmToken) {
            if (this.isFirebaseMock) {
                this.logger.log(`[MOCK NOTIFICATION] To: ${user.email} (FCM: ${user.fcmToken}) | Title: ${payload.title} | Body: ${payload.body} | Data: ${JSON.stringify(payload.data)}`);
                hasSent = true;
            }
            else {
                try {
                    const message = {
                        token: user.fcmToken,
                        notification: {
                            title: payload.title,
                            body: payload.body,
                        },
                        data: payload.data,
                    };
                    const response = await (0, messaging_1.getMessaging)().send(message);
                    this.logger.log(`FCM push notification sent. Message ID: ${response}`);
                    hasSent = true;
                }
                catch (err) {
                    this.logger.error(`Failed to send FCM push notification to user ${userId}: ${err instanceof Error ? err.message : err}`);
                }
            }
        }
        if (!hasSent) {
            this.logger.warn(`User ${userId} (${user.email}) has no registered push tokens (FCM or Expo).`);
            this.logger.log(`[MOCK NOTIFICATION - NO TOKEN] To: ${user.email} | Title: ${payload.title} | Body: ${payload.body}`);
        }
    }
    getIsFirebaseMock() {
        return this.isFirebaseMock;
    }
};
exports.NotificationsService = NotificationsService;
exports.NotificationsService = NotificationsService = NotificationsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        config_1.ConfigService])
], NotificationsService);
//# sourceMappingURL=notifications.service.js.map