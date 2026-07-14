import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';

describe('Week 3 — Driver APIs & Cancel (e2e)', () => {
  let app: INestApplication<App>;
  let driverToken: string;
  let managerToken: string;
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

    const driverLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'driver@evcharging.com', password: 'DriverPassword123!' });
    driverToken = driverLogin.body.accessToken;

    const managerLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'manager@evcharging.com', password: 'ManagerPassword123!' });
    managerToken = managerLogin.body.accessToken;

    const stations = await request(app.getHttpServer())
      .get('/stations/available')
      .set('Authorization', `Bearer ${driverToken}`);
    stationId = stations.body.data[0]._id;
    socketId = stations.body.data[0].sockets[0]._id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /stations/available returns stations for driver', async () => {
    const res = await request(app.getHttpServer())
      .get('/stations/available')
      .set('Authorization', `Bearer ${driverToken}`)
      .expect(200);

    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.meta.total).toBeGreaterThan(0);
  });

  it('GET /stations/nearby returns stations within radius', async () => {
    const res = await request(app.getHttpServer())
      .get('/stations/nearby')
      .query({ lat: 33.3152, lng: 44.3661, maxDistance: 20000 })
      .set('Authorization', `Bearer ${driverToken}`)
      .expect(200);

    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('GET /stations/:id/schedule returns booked slots', async () => {
    const res = await request(app.getHttpServer())
      .get(`/stations/${stationId}/schedule`)
      .set('Authorization', `Bearer ${driverToken}`)
      .expect(200);

    expect(res.body.stationId).toBe(stationId);
    expect(Array.isArray(res.body.bookedSlots)).toBe(true);
  });

  it('GET /reservations/me returns driver own bookings', async () => {
    const res = await request(app.getHttpServer())
      .get('/reservations/me')
      .set('Authorization', `Bearer ${driverToken}`)
      .expect(200);

    expect(res.body.data).toBeDefined();
    expect(res.body.meta).toBeDefined();
  });

  it('PATCH /reservations/:id/cancel cancels own reservation', async () => {
    const start = new Date(Date.now() + 8 * 60 * 60 * 1000);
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

    const cancelled = await request(app.getHttpServer())
      .patch(`/reservations/${created.body._id}/cancel`)
      .set('Authorization', `Bearer ${driverToken}`)
      .expect(200);

    expect(cancelled.body.status).toBe('cancelled');
  });

  it('manager can cancel reservations at managed stations', async () => {
    const start = new Date(Date.now() + 10 * 60 * 60 * 1000);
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

    const cancelled = await request(app.getHttpServer())
      .patch(`/reservations/${created.body._id}/cancel`)
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(200);

    expect(cancelled.body.status).toBe('cancelled');
  });

  it('double-booking same slot returns 409 on second attempt', async () => {
    // Far-future unique window avoids collisions with leftover reservation data
    const uniqueOffsetHours = 50_000 + (Date.now() % 200_000);
    const start = new Date(Date.now() + uniqueOffsetHours * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const payload = {
      stationId,
      socketId,
      startTime: start.toISOString(),
      endTime: end.toISOString(),
    };

    await request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', `Bearer ${driverToken}`)
      .send(payload)
      .expect(201);

    await request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', `Bearer ${driverToken}`)
      .send(payload)
      .expect(409);
  });
});
