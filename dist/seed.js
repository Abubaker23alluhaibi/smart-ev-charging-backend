"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const mongoose_1 = require("@nestjs/mongoose");
const app_module_1 = require("./app.module");
const users_service_1 = require("./users/users.service");
const user_schema_1 = require("./users/schemas/user.schema");
const station_schema_1 = require("./stations/schemas/station.schema");
const bcrypt = __importStar(require("bcryptjs"));
async function bootstrap() {
    const app = await core_1.NestFactory.createApplicationContext(app_module_1.AppModule);
    const usersService = app.get(users_service_1.UsersService);
    const stationModel = app.get((0, mongoose_1.getModelToken)(station_schema_1.Station.name));
    console.log('🌱 Starting Database Seeding...');
    const adminEmail = 'admin@evcharging.com';
    try {
        const existingAdmin = await usersService.findByEmail(adminEmail);
        if (!existingAdmin) {
            const passwordHash = await bcrypt.hash('AdminPassword123!', 10);
            await usersService.create({
                email: adminEmail,
                passwordHash,
                fullName: 'Super Admin User',
                role: user_schema_1.UserRole.SUPER_ADMIN,
            });
            console.log(`✓ Super Admin created: ${adminEmail}`);
        }
        else {
            console.log(`- Super Admin already exists: ${adminEmail}`);
        }
    }
    catch (err) {
        console.error(`❌ Failed to seed Super Admin: ${err.message}`);
    }
    const managerEmail = 'manager@evcharging.com';
    try {
        const existingManager = await usersService.findByEmail(managerEmail);
        if (!existingManager) {
            const passwordHash = await bcrypt.hash('ManagerPassword123!', 10);
            await usersService.create({
                email: managerEmail,
                passwordHash,
                fullName: 'Station Manager User',
                role: user_schema_1.UserRole.STATION_MANAGER,
            });
            console.log(`✓ Station Manager created: ${managerEmail}`);
        }
        else {
            console.log(`- Station Manager already exists: ${managerEmail}`);
        }
    }
    catch (err) {
        console.error(`❌ Failed to seed Station Manager: ${err.message}`);
    }
    const driverEmail = 'driver@evcharging.com';
    try {
        const existingDriver = await usersService.findByEmail(driverEmail);
        if (!existingDriver) {
            const passwordHash = await bcrypt.hash('DriverPassword123!', 10);
            await usersService.create({
                email: driverEmail,
                passwordHash,
                fullName: 'Default Driver User',
                role: user_schema_1.UserRole.DRIVER,
                vehicle: {
                    make: 'Tesla',
                    model: 'Model 3',
                    connectorType: user_schema_1.ConnectorType.CCS2,
                },
            });
            console.log(`✓ Driver created: ${driverEmail}`);
        }
        else {
            console.log(`- Driver already exists: ${driverEmail}`);
        }
    }
    catch (err) {
        console.error(`❌ Failed to seed Driver: ${err.message}`);
    }
    const manager = await usersService.findByEmail('manager@evcharging.com');
    if (manager) {
        const sampleStations = [
            {
                code: 'STN-BGD-01',
                name: 'Baghdad Downtown Hub',
                address: 'Karrada, Baghdad',
                managerId: manager._id,
                pricePerKwh: 0.35,
                location: { type: 'Point', coordinates: [44.3661, 33.3152] },
                sockets: [
                    { label: 'Socket A', type: user_schema_1.ConnectorType.CCS2, maxPowerKw: 50, status: station_schema_1.SocketStatus.AVAILABLE },
                    { label: 'Socket B', type: user_schema_1.ConnectorType.TYPE_2, maxPowerKw: 22, status: station_schema_1.SocketStatus.AVAILABLE },
                ],
            },
            {
                code: 'STN-BGD-02',
                name: 'Al-Mansour Charging Point',
                address: 'Al-Mansour, Baghdad',
                managerId: manager._id,
                pricePerKwh: 0.32,
                location: { type: 'Point', coordinates: [44.3215, 33.3128] },
                sockets: [
                    { label: 'Socket A', type: user_schema_1.ConnectorType.CCS2, maxPowerKw: 150, status: station_schema_1.SocketStatus.AVAILABLE },
                ],
            },
        ];
        for (const stationData of sampleStations) {
            try {
                const existing = await stationModel.findOne({ code: stationData.code }).exec();
                if (!existing) {
                    await stationModel.create(stationData);
                    console.log(`✓ Station created: ${stationData.code}`);
                }
                else {
                    console.log(`- Station already exists: ${stationData.code}`);
                }
            }
            catch (err) {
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
//# sourceMappingURL=seed.js.map