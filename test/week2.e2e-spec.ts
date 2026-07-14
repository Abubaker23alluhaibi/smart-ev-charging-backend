import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';

describe('Week 2 — Stations & Reservations (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let driverToken: string;
  let managerId: string;
  let stationId: string;
  let socketId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    const adminLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@evcharging.com', password: 'AdminPassword123!' });
    adminToken = adminLogin.body.accessToken;

    const driverLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'driver@evcharging.com', password: 'DriverPassword123!' });
    driverToken = driverLogin.body.accessToken;

    const managerLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'manager@evcharging.com', password: 'ManagerPassword123!' });
    managerId = managerLogin.body.user.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('DRIVER cannot create stations (403)', () => {
    return request(app.getHttpServer())
      .post('/stations')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        code: 'STN-TEST-FORBIDDEN',
        name: 'Test',
        address: 'Test Address',
        pricePerKwh: 0.3,
        sockets: [{ label: 'A', type: 'CCS2', maxPowerKw: 50 }],
      })
      .expect(403);
  });

  it('SUPER_ADMIN can create a station (201)', async () => {
    const code = `STN-E2E-${Date.now()}`;
    const res = await request(app.getHttpServer())
      .post('/stations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code,
        name: 'E2E Test Station',
        address: 'Test Street 1',
        managerId,
        pricePerKwh: 0.4,
        location: { lng: 44.36, lat: 33.31 },
        sockets: [
          { label: 'Socket A', type: 'CCS2', maxPowerKw: 50 },
          { label: 'Socket B', type: 'TYPE_2', maxPowerKw: 22 },
        ],
      })
      .expect(201);

    expect(res.body.code).toBe(code);
    expect(res.body.sockets).toHaveLength(2);
    stationId = res.body._id;
    socketId = res.body.sockets[0]._id;
  });

  it('duplicate station code returns 409', () => {
    return request(app.getHttpServer())
      .post('/stations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'STN-BGD-01',
        name: 'Duplicate',
        address: 'Duplicate Address',
        managerId,
        pricePerKwh: 0.3,
        sockets: [{ label: 'A', type: 'CCS2', maxPowerKw: 50 }],
      })
      .expect(409);
  });

  it('DRIVER can create a reservation (201)', async () => {
    const start = new Date(Date.now() + 2 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 60 * 60 * 1000);

    const res = await request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        stationId,
        socketId,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      })
      .expect(201);

    expect(res.body.status).toBe('confirmed');
    expect(res.body.totalCost).toBeGreaterThan(0);
  });

  it('overlapping reservation returns 409', async () => {
    const start = new Date(Date.now() + 2.5 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 60 * 60 * 1000);

    return request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        stationId,
        socketId,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      })
      .expect(409);
  });

  it('booking shorter than 30 minutes returns 400', async () => {
    const start = new Date(Date.now() + 5 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 15 * 60 * 1000);

    return request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        stationId,
        socketId,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      })
      .expect(400);
  });
});
