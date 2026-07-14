import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Server, Socket } from 'socket.io';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RealtimeEvents, REALTIME_NAMESPACE, stationRoom } from './realtime.events';
import { JoinStationDto } from './dto/join-station.dto';
import { RealtimeService } from './realtime.service';

@WebSocketGateway({
  namespace: REALTIME_NAMESPACE,
  cors: {
    origin: process.env.CORS_ORIGINS
      ? process.env.CORS_ORIGINS.split(',')
      : ['http://localhost:5173', 'http://localhost:19006'],
    credentials: true,
  },
})
export class RealtimeGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly realtimeService: RealtimeService,
  ) {}

  afterInit(): void {
    this.realtimeService.registerGateway(this);
    this.logger.log(`WebSocket gateway ready on namespace ${REALTIME_NAMESPACE}`);
  }

  async handleConnection(client: Socket): Promise<void> {
    try {
      const token = this.extractToken(client);
      if (!token) {
        throw new UnauthorizedException('No token provided.');
      }
      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get<string>('JWT_SECRET') || 'dev-secret',
      });
      client.data.user = payload;
      this.logger.log(`Client connected: ${client.id} (${payload.email})`);
    } catch {
      this.logger.warn(`Client rejected: ${client.id}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket): void {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage(RealtimeEvents.JOIN_STATION)
  async handleJoinStation(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: JoinStationDto,
  ): Promise<{ event: string; data: { stationId: string; room: string } }> {
    const dto = plainToInstance(JoinStationDto, body);
    const errors = await validate(dto);
    if (errors.length > 0) {
      return {
        event: 'error',
        data: { stationId: '', room: '' },
      };
    }

    const room = stationRoom(dto.stationId);
    await client.join(room);
    this.logger.log(`Client ${client.id} joined room ${room}`);

    return {
      event: 'joined',
      data: { stationId: dto.stationId, room },
    };
  }

  private extractToken(client: Socket): string | undefined {
    const authToken = client.handshake.auth?.token as string | undefined;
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
}
