import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AppModule } from './app.module';
import { UsersService } from './users/users.service';
import { UserRole, ConnectorType } from './users/schemas/user.schema';
import { Station, StationDocument, SocketStatus } from './stations/schemas/station.schema';
import * as bcrypt from 'bcryptjs';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const usersService = app.get(UsersService);
  const stationModel = app.get<Model<StationDocument>>(getModelToken(Station.name));

  console.log('🌱 Starting Database Seeding...');

  // 1. Seed Super Admin
  const adminEmail = 'admin@evcharging.com';
  try {
    const existingAdmin = await usersService.findByEmail(adminEmail);
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash('AdminPassword123!', 10);
      await usersService.create({
        email: adminEmail,
        passwordHash,
        fullName: 'Super Admin User',
        role: UserRole.SUPER_ADMIN,
      });
      console.log(`✓ Super Admin created: ${adminEmail}`);
    } else {
      console.log(`- Super Admin already exists: ${adminEmail}`);
    }
  } catch (err) {
    console.error(`❌ Failed to seed Super Admin: ${err.message}`);
  }

  // 2. Seed Station Manager
  const managerEmail = 'manager@evcharging.com';
  try {
    const existingManager = await usersService.findByEmail(managerEmail);
    if (!existingManager) {
      const passwordHash = await bcrypt.hash('ManagerPassword123!', 10);
      await usersService.create({
        email: managerEmail,
        passwordHash,
        fullName: 'Station Manager User',
        role: UserRole.STATION_MANAGER,
      });
      console.log(`✓ Station Manager created: ${managerEmail}`);
    } else {
      console.log(`- Station Manager already exists: ${managerEmail}`);
    }
  } catch (err) {
    console.error(`❌ Failed to seed Station Manager: ${err.message}`);
  }

  // 3. Seed Driver
  const driverEmail = 'driver@evcharging.com';
  try {
    const existingDriver = await usersService.findByEmail(driverEmail);
    if (!existingDriver) {
      const passwordHash = await bcrypt.hash('DriverPassword123!', 10);
      await usersService.create({
        email: driverEmail,
        passwordHash,
        fullName: 'Default Driver User',
        role: UserRole.DRIVER,
        vehicle: {
          make: 'Tesla',
          model: 'Model 3',
          connectorType: ConnectorType.CCS2,
        },
      });
      console.log(`✓ Driver created: ${driverEmail}`);
    } else {
      console.log(`- Driver already exists: ${driverEmail}`);
    }
  } catch (err) {
    console.error(`❌ Failed to seed Driver: ${err.message}`);
  }

  // 4. Seed sample stations
  const manager = await usersService.findByEmail('manager@evcharging.com');
  if (manager) {
    const sampleStations = [
      {
        code: 'STN-BGD-01',
        name: 'Baghdad Downtown Hub',
        address: 'Karrada, Baghdad',
        managerId: manager._id,
        pricePerKwh: 0.35,
        location: { type: 'Point' as const, coordinates: [44.3661, 33.3152] },
        sockets: [
          { label: 'Socket A', type: ConnectorType.CCS2, maxPowerKw: 50, status: SocketStatus.AVAILABLE },
          { label: 'Socket B', type: ConnectorType.TYPE_2, maxPowerKw: 22, status: SocketStatus.AVAILABLE },
        ],
      },
      {
        code: 'STN-BGD-02',
        name: 'Al-Mansour Charging Point',
        address: 'Al-Mansour, Baghdad',
        managerId: manager._id,
        pricePerKwh: 0.32,
        location: { type: 'Point' as const, coordinates: [44.3215, 33.3128] },
        sockets: [
          { label: 'Socket A', type: ConnectorType.CCS2, maxPowerKw: 150, status: SocketStatus.AVAILABLE },
        ],
      },
    ];

    for (const stationData of sampleStations) {
      try {
        const existing = await stationModel.findOne({ code: stationData.code }).exec();
        if (!existing) {
          await stationModel.create(stationData);
          console.log(`✓ Station created: ${stationData.code}`);
        } else {
          console.log(`- Station already exists: ${stationData.code}`);
        }
      } catch (err) {
        console.error(`❌ Failed to seed station ${stationData.code}: ${err.message}`);
      }
    }
  }

  console.log('✅ Database Seeding completed successfully!');
  await app.close();
}

bootstrap().catch((err) => {
  console.error('❌ Seeding process failed completely:', err);
  process.exit(1);
});
