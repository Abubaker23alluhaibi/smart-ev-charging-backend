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
var RealtimeGateway_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RealtimeGateway = void 0;
const websockets_1 = require("@nestjs/websockets");
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const socket_io_1 = require("socket.io");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const realtime_events_1 = require("./realtime.events");
const join_station_dto_1 = require("./dto/join-station.dto");
const realtime_service_1 = require("./realtime.service");
let RealtimeGateway = RealtimeGateway_1 = class RealtimeGateway {
    jwtService;
    configService;
    realtimeService;
    server;
    logger = new common_1.Logger(RealtimeGateway_1.name);
    constructor(jwtService, configService, realtimeService) {
        this.jwtService = jwtService;
        this.configService = configService;
        this.realtimeService = realtimeService;
    }
    afterInit() {
        this.realtimeService.registerGateway(this);
        this.logger.log(`WebSocket gateway ready on namespace ${realtime_events_1.REALTIME_NAMESPACE}`);
    }
    async handleConnection(client) {
        try {
            const token = this.extractToken(client);
            if (!token) {
                throw new common_1.UnauthorizedException('No token provided.');
            }
            const payload = await this.jwtService.verifyAsync(token, {
                secret: this.configService.get('JWT_SECRET') || 'dev-secret',
            });
            client.data.user = payload;
            this.logger.log(`Client connected: ${client.id} (${payload.email})`);
        }
        catch {
            this.logger.warn(`Client rejected: ${client.id}`);
            client.disconnect();
        }
    }
    handleDisconnect(client) {
        this.logger.log(`Client disconnected: ${client.id}`);
    }
    async handleJoinStation(client, body) {
        const dto = (0, class_transformer_1.plainToInstance)(join_station_dto_1.JoinStationDto, body);
        const errors = await (0, class_validator_1.validate)(dto);
        if (errors.length > 0) {
            return {
                event: 'error',
                data: { stationId: '', room: '' },
            };
        }
        const room = (0, realtime_events_1.stationRoom)(dto.stationId);
        await client.join(room);
        this.logger.log(`Client ${client.id} joined room ${room}`);
        return {
            event: 'joined',
            data: { stationId: dto.stationId, room },
        };
    }
    extractToken(client) {
        const authToken = client.handshake.auth?.token;
        if (authToken) {
            return authToken;
        }
        const header = client.handshake.headers?.authorization;
        if (header?.startsWith('Bearer ')) {
            return header.slice(7);
        }
        const queryToken = client.handshake.query?.token;
        if (typeof queryToken === 'string') {
            return queryToken;
        }
        return undefined;
    }
};
exports.RealtimeGateway = RealtimeGateway;
__decorate([
    (0, websockets_1.WebSocketServer)(),
    __metadata("design:type", socket_io_1.Server)
], RealtimeGateway.prototype, "server", void 0);
__decorate([
    (0, websockets_1.SubscribeMessage)(realtime_events_1.RealtimeEvents.JOIN_STATION),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [socket_io_1.Socket,
        join_station_dto_1.JoinStationDto]),
    __metadata("design:returntype", Promise)
], RealtimeGateway.prototype, "handleJoinStation", null);
exports.RealtimeGateway = RealtimeGateway = RealtimeGateway_1 = __decorate([
    (0, websockets_1.WebSocketGateway)({
        namespace: realtime_events_1.REALTIME_NAMESPACE,
        cors: {
            origin: process.env.CORS_ORIGINS
                ? process.env.CORS_ORIGINS.split(',')
                : ['http://localhost:5173', 'http://localhost:19006'],
            credentials: true,
        },
    }),
    __metadata("design:paramtypes", [jwt_1.JwtService,
        config_1.ConfigService,
        realtime_service_1.RealtimeService])
], RealtimeGateway);
//# sourceMappingURL=realtime.gateway.js.map