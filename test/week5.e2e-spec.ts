import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { GlobalHttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { RealtimeService } from '../src/realtime/realtime.service';
import { RealtimeGateway } from '../src/realtime/realtime.gateway';
import { PowerSimulationService } from '../src/realtime/power-simulation.service';

describe('Week 5 — WebSocket Realtime (e2e)', () => {
  let app: INestApplication<App>;
  let driverToken: string;
  let adminToken: string;
  let stationId: string;
  let socketId: string;
  let realtimeService: RealtimeService;

  beforeAll(async () => {
    process.env.POWER_SIMULATION_ENABLED = 'false';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useWebSocketAdapter(new IoAdapter(app));
    app.use(cookieParser());
    app.useGlobalFilters(new GlobalHttpExceptionFilter());
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.listen(0);

    realtimeService = app.get(RealtimeService);

    const driverLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'driver@evcharging.com', password: 'DriverPassword123!' });
    driverToken = driverLogin.body.accessToken;

    const adminLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@evcharging.com', password: 'AdminPassword123!' });
    adminToken = adminLogin.body.accessToken;

    const stations = await request(app.getHttpServer())
      .get('/stations/available')
      .set('Authorization', `Bearer ${driverToken}`);
    stationId = stations.body.data[0]._id;
    socketId = stations.body.data[0].sockets[0]._id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers RealtimeGateway and PowerSimulationService', () => {
    expect(app.get(RealtimeGateway)).toBeDefined();
    expect(app.get(PowerSimulationService)).toBeDefined();
  });

  it('broadcasts reservation:updated on booking create', async () => {
    const emitSpy = jest.spyOn(realtimeService, 'emitReservationUpdated');

    const start = new Date(Date.now() + (300 + Math.floor(Math.random() * 100)) * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 60 * 60 * 1000);

    await request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        stationId,
        socketId,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      })
      .expect(201);

    expect(emitSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        stationId,
        status: 'confirmed',
      }),
    );

    emitSpy.mockRestore();
  });

  it('broadcasts reservation:updated on cancel', async () => {
    const emitSpy = jest.spyOn(realtimeService, 'emitReservationUpdated');

    const start = new Date(Date.now() + (400 + Math.floor(Math.random() * 100)) * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 60 * 60 * 1000);

    const created = await request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        stationId,
        socketId,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      })
      .expect(201);

    emitSpy.mockClear();

    await request(app.getHttpServer())
      .patch(`/reservations/${created.body._id}/cancel`)
      .set('Authorization', `Bearer ${driverToken}`)
      .expect(200);

    expect(emitSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        stationId,
        status: 'cancelled',
      }),
    );

    emitSpy.mockRestore();
  });

  it('broadcasts station:status when admin updates station status', async () => {
    const emitSpy = jest.spyOn(realtimeService, 'emitStationStatus');

    await request(app.getHttpServer())
      .patch(`/stations/${stationId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'maintenance' })
      .expect(200);

    expect(emitSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        stationId,
        status: 'maintenance',
      }),
    );

    await request(app.getHttpServer())
      .patch(`/stations/${stationId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'available' });

    emitSpy.mockRestore();
  });
});
