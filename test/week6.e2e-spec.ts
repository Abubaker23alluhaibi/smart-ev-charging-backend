import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { App } from 'supertest/types';
import { Types, Model } from 'mongoose';
import { getModelToken } from '@nestjs/mongoose';
import { AppModule } from '../src/app.module';
import { GlobalHttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { NotificationsService } from '../src/notifications/notifications.service';
import { SchedulerService } from '../src/notifications/scheduler.service';
import { PowerSimulationService } from '../src/realtime/power-simulation.service';
import { Reservation, ReservationDocument, ReservationStatus } from '../src/reservations/schemas/reservation.schema';

describe('Week 6 — Push Notifications & Reminders (e2e)', () => {
  let app: INestApplication<App>;
  let driverToken: string;
  let driverId: string;
  let stationId: string;
  let socketId: string;
  let notificationsService: NotificationsService;
  let schedulerService: SchedulerService;
  let powerSimulationService: PowerSimulationService;
  let reservationModel: Model<ReservationDocument>;

  beforeAll(async () => {
    // Disable automatic periodic power simulation during test run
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
    await app.init();

    notificationsService = app.get(NotificationsService);
    schedulerService = app.get(SchedulerService);
    powerSimulationService = app.get(PowerSimulationService);
    reservationModel = app.get(getModelToken(Reservation.name));

    // Log in as testing driver
    const driverLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'driver@evcharging.com', password: 'DriverPassword123!' });
    driverToken = driverLogin.body.accessToken;
    driverId = String(driverLogin.body.user.id ?? driverLogin.body.user._id);

    // Get an available station and socket for test bookings
    const stations = await request(app.getHttpServer())
      .get('/stations/available')
      .set('Authorization', `Bearer ${driverToken}`)
      .expect(200);

    expect(stations.body.data?.length).toBeGreaterThan(0);
    expect(stations.body.data[0].sockets?.length).toBeGreaterThan(0);

    stationId = String(stations.body.data[0]._id);
    socketId = String(stations.body.data[0].sockets[0]._id);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('POST /users/me/push-token', () => {
    it('successfully registers an Expo push token', async () => {
      await request(app.getHttpServer())
        .post('/users/me/push-token')
        .set('Authorization', `Bearer ${driverToken}`)
        .send({
          token: 'ExponentPushToken[testing-expo-token-123]',
          type: 'expo',
        })
        .expect(200);

      const profile = await request(app.getHttpServer())
        .get('/users/me')
        .set('Authorization', `Bearer ${driverToken}`);

      expect(profile.body.expoPushToken).toBe('ExponentPushToken[testing-expo-token-123]');
    });

    it('successfully registers an FCM token', async () => {
      await request(app.getHttpServer())
        .post('/users/me/push-token')
        .set('Authorization', `Bearer ${driverToken}`)
        .send({
          token: 'fcm-testing-token-456',
          type: 'fcm',
        })
        .expect(200);

      const profile = await request(app.getHttpServer())
        .get('/users/me')
        .set('Authorization', `Bearer ${driverToken}`);

      expect(profile.body.fcmToken).toBe('fcm-testing-token-456');
    });

    it('fails when token or type is missing or invalid', async () => {
      await request(app.getHttpServer())
        .post('/users/me/push-token')
        .set('Authorization', `Bearer ${driverToken}`)
        .send({
          token: '',
          type: 'expo',
        })
        .expect(400);

      await request(app.getHttpServer())
        .post('/users/me/push-token')
        .set('Authorization', `Bearer ${driverToken}`)
        .send({
          token: 'some-token',
          type: 'invalid-type',
        })
        .expect(400);
    });
  });

  describe('15-Minute Booking Reminder (Scheduler)', () => {
    it('sends reminder for reservations starting in 15 minutes and updates flag', async () => {
      const sendPushSpy = jest.spyOn(notificationsService, 'sendPushNotification').mockResolvedValue(undefined);

      // Create a reservation that starts in 13 minutes (which is within the 15-minute window)
      const startTime = new Date(Date.now() + 13 * 60 * 1000);
      const endTime = new Date(startTime.getTime() + 60 * 60 * 1000);

      const reservation = await reservationModel.create({
        userId: new Types.ObjectId(driverId),
        stationId: new Types.ObjectId(stationId),
        socketId: new Types.ObjectId(socketId),
        startTime,
        endTime,
        status: ReservationStatus.CONFIRMED,
        reminderSent: false,
      });

      // Run reminder checks
      const notifiedCount = await schedulerService.checkReminders();
      expect(notifiedCount).toBe(1);
      expect(sendPushSpy).toHaveBeenCalledWith(
        driverId.toString(),
        expect.objectContaining({
          title: 'Upcoming Booking Reminder',
        }),
      );

      // Check database to ensure reminderSent flag is updated to true
      const updatedReservation = await reservationModel.findById(reservation._id).exec();
      expect(updatedReservation?.reminderSent).toBe(true);

      // Running checkReminders again should find 0 reservations
      sendPushSpy.mockClear();
      const secondCheckCount = await schedulerService.checkReminders();
      expect(secondCheckCount).toBe(0);
      expect(sendPushSpy).not.toHaveBeenCalled();

      sendPushSpy.mockRestore();
    });

    it('does not send reminder for reservations starting in more than 15 minutes', async () => {
      const sendPushSpy = jest.spyOn(notificationsService, 'sendPushNotification').mockResolvedValue(undefined);

      // Clear leftover bookings that could still fall inside the 15-minute reminder window
      await reservationModel.updateMany(
        { reminderSent: { $ne: true }, status: ReservationStatus.CONFIRMED },
        { $set: { reminderSent: true } },
      );

      // Create a reservation that starts in 30 minutes (outside the 15-minute window)
      const startTime = new Date(Date.now() + 30 * 60 * 1000);
      const endTime = new Date(startTime.getTime() + 60 * 60 * 1000);

      await reservationModel.create({
        userId: new Types.ObjectId(driverId),
        stationId: new Types.ObjectId(stationId),
        socketId: new Types.ObjectId(socketId),
        startTime,
        endTime,
        status: ReservationStatus.CONFIRMED,
        reminderSent: false,
      });

      const notifiedCount = await schedulerService.checkReminders();
      expect(notifiedCount).toBe(0);
      expect(sendPushSpy).not.toHaveBeenCalled();

      sendPushSpy.mockRestore();
    });
  });

  describe('Charging Completion Push Notification (PowerSimulationService)', () => {
    it('sends notification when simulated state of charge reaches 100%', async () => {
      const sendPushSpy = jest
        .spyOn(notificationsService, 'sendPushNotification')
        .mockResolvedValue(undefined);

      // Booking almost finished → progress >= 0.95 on first tick
      const startTime = new Date(Date.now() - 60 * 60 * 1000);
      const endTime = new Date(Date.now() + 60 * 1000);

      const reservation = await reservationModel.create({
        userId: new Types.ObjectId(String(driverId)),
        stationId: new Types.ObjectId(String(stationId)),
        socketId: new Types.ObjectId(String(socketId)),
        startTime,
        endTime,
        status: ReservationStatus.CONFIRMED,
        estimatedKwh: 15.5,
      });

      expect(reservation._id).toBeDefined();
      expect(String(stationId)).toMatch(/^[a-f0-9]{24}$/i);
      expect(String(socketId)).toMatch(/^[a-f0-9]{24}$/i);

      await (powerSimulationService as any).tick();

      // One more tick if the first created the session without completing
      if (sendPushSpy.mock.calls.length === 0) {
        await (powerSimulationService as any).tick();
      }

      expect(sendPushSpy).toHaveBeenCalledWith(
        String(driverId),
        expect.objectContaining({
          title: 'Charging Completed',
          body: expect.stringContaining('15.5 kWh'),
        }),
      );

      const completedReservation = await reservationModel.findById(reservation._id).exec();
      expect(completedReservation?.status).toBe(ReservationStatus.COMPLETED);

      sendPushSpy.mockRestore();
    });
  });
});
