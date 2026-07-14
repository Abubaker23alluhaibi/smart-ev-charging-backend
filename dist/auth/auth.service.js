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
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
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
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const bcrypt = __importStar(require("bcryptjs"));
const users_service_1 = require("../users/users.service");
let AuthService = class AuthService {
    usersService;
    jwtService;
    configService;
    constructor(usersService, jwtService, configService) {
        this.usersService = usersService;
        this.jwtService = jwtService;
        this.configService = configService;
    }
    async register(registerDto) {
        const { password, ...userData } = registerDto;
        const passwordHash = await bcrypt.hash(password, 10);
        return this.usersService.create({
            ...userData,
            passwordHash,
        });
    }
    async validateUser(loginDto) {
        const user = await this.usersService.findByEmail(loginDto.email);
        if (!user) {
            throw new common_1.UnauthorizedException('Invalid email or password.');
        }
        const isValid = await bcrypt.compare(loginDto.password, user.passwordHash);
        if (!isValid) {
            throw new common_1.UnauthorizedException('Invalid email or password.');
        }
        return user;
    }
    async login(user) {
        const payload = { email: user.email, role: user.role };
        return this.generateTokens(user._id.toString(), payload);
    }
    async refresh(refreshToken) {
        try {
            const decoded = this.jwtService.verify(refreshToken, {
                secret: this.configService.get('JWT_REFRESH_SECRET'),
            });
            const user = await this.usersService.findById(decoded.sub);
            if (!user) {
                throw new common_1.UnauthorizedException('User not found.');
            }
            const payload = { email: user.email, role: user.role };
            return this.generateTokens(user._id.toString(), payload);
        }
        catch (err) {
            throw new common_1.UnauthorizedException('Invalid or expired refresh token.');
        }
    }
    async forgotPassword(dto) {
        const user = await this.usersService.findByEmail(dto.email);
        if (!user) {
            return {
                message: 'If the email exists, a reset OTP has been sent.',
            };
        }
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
        await this.usersService.setPasswordResetOtp(user._id.toString(), otp, expiresAt);
        const isDev = this.configService.get('NODE_ENV') !== 'production';
        if (isDev) {
            console.log(`[DEV OTP] Password reset for ${dto.email}: ${otp} (expires in 15 min)`);
        }
        return {
            message: 'If the email exists, a reset OTP has been sent.',
            ...(isDev ? { devOtp: otp } : {}),
        };
    }
    async resetPassword(dto) {
        const user = await this.usersService.findByEmailWithResetFields(dto.email);
        if (!user || !user.passwordResetOtp || !user.passwordResetExpires) {
            throw new common_1.BadRequestException('Invalid or expired OTP.');
        }
        if (user.passwordResetExpires.getTime() < Date.now()) {
            throw new common_1.BadRequestException('OTP has expired. Request a new one.');
        }
        if (user.passwordResetOtp !== dto.otp) {
            throw new common_1.BadRequestException('Invalid or expired OTP.');
        }
        const passwordHash = await bcrypt.hash(dto.newPassword, 10);
        await this.usersService.updatePassword(user._id.toString(), passwordHash);
        return { message: 'Password reset successfully.' };
    }
    async generateTokens(userId, payload) {
        const accessToken = this.jwtService.sign({ sub: userId, ...payload }, {
            secret: this.configService.get('JWT_SECRET') || 'dev-secret',
            expiresIn: (this.configService.get('JWT_EXPIRES_IN') || '15m'),
        });
        const refreshToken = this.jwtService.sign({ sub: userId }, {
            secret: this.configService.get('JWT_REFRESH_SECRET') || 'dev-refresh-secret',
            expiresIn: (this.configService.get('JWT_REFRESH_EXPIRES_IN') || '7d'),
        });
        return {
            accessToken,
            refreshToken,
        };
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [users_service_1.UsersService,
        jwt_1.JwtService,
        config_1.ConfigService])
], AuthService);
//# sourceMappingURL=auth.service.js.map