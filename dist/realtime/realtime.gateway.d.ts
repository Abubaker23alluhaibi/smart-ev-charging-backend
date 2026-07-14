import { OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit } from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Server, Socket } from 'socket.io';
import { JoinStationDto } from './dto/join-station.dto';
import { RealtimeService } from './realtime.service';
export declare class RealtimeGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
    private readonly jwtService;
    private readonly configService;
    private readonly realtimeService;
    server: Server;
    private readonly logger;
    constructor(jwtService: JwtService, configService: ConfigService, realtimeService: RealtimeService);
    afterInit(): void;
    handleConnection(client: Socket): Promise<void>;
    handleDisconnect(client: Socket): void;
    handleJoinStation(client: Socket, body: JoinStationDto): Promise<{
        event: string;
        data: {
            stationId: string;
            room: string;
        };
    }>;
    private extractToken;
}
