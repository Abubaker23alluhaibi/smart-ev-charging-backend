import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { GlobalHttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { LoggingInterceptor } from '../src/common/interceptors/logging.interceptor';

describe('Week 4 — Reports, Auth OTP & API Polish (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let driverToken: string;
  let devOtp: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    app.useGlobalFilters(new GlobalHttpExceptionFilter());
    app.useGlobalInterceptors(new LoggingInterceptor());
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
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /reports/revenue returns aggregation for admin', async () => {
    const res = await request(app.getHttpServer())
      .get('/reports/revenue')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.summary).toBeDefined();
    expect(res.body.summary.currency).toBe('USD');
    expect(res.body.byStation).toBeDefined();
  });

  it('GET /reports/energy returns kWh summary', async () => {
    const res = await request(app.getHttpServer())
      .get('/reports/energy')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.summary.totalKwh).toBeDefined();
    expect(res.body.byStation.data).toBeDefined();
  });

  it('GET /reports/export returns PDF/Excel metadata', async () => {
    const res = await request(app.getHttpServer())
      .get('/reports/export')
      .query({ format: 'excel' })
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.format).toBe('excel');
    expect(res.body.filename).toContain('.xlsx');
    expect(res.body.columns.length).toBeGreaterThan(0);
  });

  it('DRIVER cannot access reports (403)', () => {
    return request(app.getHttpServer())
      .get('/reports/revenue')
      .set('Authorization', `Bearer ${driverToken}`)
      .expect(403);
  });

  it('POST /auth/forgot-password returns OTP stub in dev', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/forgot-password')
      .send({ email: 'driver@evcharging.com' })
      .expect(200);

    expect(res.body.message).toContain('OTP');
    expect(res.body.devOtp).toHaveLength(6);
    devOtp = res.body.devOtp;
  });

  it('POST /auth/reset-password updates password with OTP', async () => {
    await request(app.getHttpServer())
      .post('/auth/reset-password')
      .send({
        email: 'driver@evcharging.com',
        otp: devOtp,
        newPassword: 'DriverPassword123!',
      })
      .expect(200);

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'driver@evcharging.com', password: 'DriverPassword123!' })
      .expect(200);
  });

  it('GET /users/me returns profile without passwordHash', async () => {
    const res = await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${driverToken}`)
      .expect(200);

    expect(res.body.email).toBe('driver@evcharging.com');
    expect(res.body.passwordHash).toBeUndefined();
  });

  it('error responses include timestamp and path', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'wrong@test.com', password: 'wrong' })
      .expect(401);

    expect(res.body.timestamp).toBeDefined();
    expect(res.body.path).toBeDefined();
    expect(res.body.statusCode).toBe(401);
  });
});
