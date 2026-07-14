import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { GlobalHttpExceptionFilter } from '../src/common/filters/http-exception.filter';

describe('Week 7 — Security, Caching, & Health Checks (e2e)', () => {
  let app: INestApplication<App>;
  let driverToken: string;
  let adminToken: string;

  beforeAll(async () => {
    // Ensure we run in test/development mode with default variables
    process.env.POWER_SIMULATION_ENABLED = 'false';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    app.useGlobalFilters(new GlobalHttpExceptionFilter());
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    // Log in as testing driver
    const driverLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'driver@evcharging.com', password: 'DriverPassword123!' });
    driverToken = driverLogin.body.accessToken;

    // Log in as admin
    const adminLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@evcharging.com', password: 'AdminPassword123!' });
    adminToken = adminLogin.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /health', () => {
    it('returns system health status and database up status', async () => {
      const res = await request(app.getHttpServer())
        .get('/health')
        .expect(200);

      expect(res.body.status).toBe('ok');
      expect(res.body.info.mongodb.status).toBe('up');
    });
  });

  describe('DTO Validation / NoSQL injection guard', () => {
    it('rejects login body with unexpected Mongo operators (400)', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: { $gt: '' },
          password: 'anything',
        })
        .expect(400);

      expect(res.body.statusCode).toBe(400);
      expect(res.body.path).toBe('/auth/login');
    });
  });

  describe('RBAC', () => {
    it('DRIVER gets 403 on admin station create', async () => {
      await request(app.getHttpServer())
        .post('/stations')
        .set('Authorization', `Bearer ${driverToken}`)
        .send({
          code: `ST-RBAC-${Date.now()}`,
          name: 'Forbidden',
          address: 'Nowhere',
          pricePerKwh: 0.3,
          sockets: [{ label: 'A', type: 'CCS2', maxPowerKw: 50 }],
        })
        .expect(403);
    });
  });

  describe('Caching & Cache Invalidation', () => {
    it('returns available stations and invalidates cache on station creation', async () => {
      // 1. Initial query to available stations (gets cached)
      const firstRes = await request(app.getHttpServer())
        .get('/stations/available')
        .set('Authorization', `Bearer ${driverToken}`)
        .expect(200);

      const initialCount = firstRes.body.data.length;

      // 2. Create a new station as admin (this must trigger cache.clear())
      const uniqueCode = `ST-${Date.now()}`;
      await request(app.getHttpServer())
        .post('/stations')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: uniqueCode,
          name: 'E2E Cache Test Station',
          address: '123 Cache Road',
          managerId: firstRes.body.data[0].managerId, // reuse manager
          pricePerKwh: 0.25,
          sockets: [
            {
              label: 'Socket X',
              type: 'TYPE_2',
              maxPowerKw: 22,
              status: 'available',
            },
          ],
          location: {
            lng: 44.36,
            lat: 33.31,
          },
        })
        .expect(201);

      // 3. Query available stations again. Since cache was cleared, it must return the new station
      const secondRes = await request(app.getHttpServer())
        .get('/stations/available')
        .set('Authorization', `Bearer ${driverToken}`)
        .expect(200);

      expect(secondRes.body.data.length).toBe(initialCount + 1);
      const codes = secondRes.body.data.map((s: any) => s.code);
      expect(codes).toContain(uniqueCode);
    });
  });

  describe('Rate Limiting (Throttler)', () => {
    it('returns 429 Too Many Requests when hitting auth controller over the limit', async () => {
      // Hitting /auth/login repeatedly. Limit is set to 10 requests per minute on AuthController.
      // We will perform 12 requests. The 11th and 12th should be throttled (429).
      const requests = Array.from({ length: 12 }).map(() =>
        request(app.getHttpServer())
          .post('/auth/login')
          .send({ email: 'wrong@evcharging.com', password: 'wrong' })
      );

      const responses = await Promise.all(requests);
      const statuses = responses.map((r) => r.status);

      const throttleCount = statuses.filter((status) => status === 429).length;
      expect(throttleCount).toBeGreaterThan(0);
    });
  });
});
