import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UserDocument } from '../users/schemas/user.schema';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(registerDto: RegisterDto): Promise<UserDocument> {
    const { password, ...userData } = registerDto;
    const passwordHash = await bcrypt.hash(password, 10);
    return this.usersService.create({
      ...userData,
      passwordHash,
    });
  }

  async validateUser(loginDto: LoginDto): Promise<UserDocument> {
    const user = await this.usersService.findByEmail(loginDto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password.');
    }
    const isValid = await bcrypt.compare(loginDto.password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedException('Invalid email or password.');
    }
    return user;
  }

  async login(user: UserDocument) {
    const payload = { email: user.email, role: user.role };
    return this.generateTokens(user._id.toString(), payload);
  }

  async refresh(refreshToken: string) {
    try {
      const decoded = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });
      const user = await this.usersService.findById(decoded.sub);
      if (!user) {
        throw new UnauthorizedException('User not found.');
      }
      const payload = { email: user.email, role: user.role };
      return this.generateTokens(user._id.toString(), payload);
    } catch (err) {
      throw new UnauthorizedException('Invalid or expired refresh token.');
    }
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string; devOtp?: string }> {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      return {
        message: 'If the email exists, a reset OTP has been sent.',
      };
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await this.usersService.setPasswordResetOtp(user._id.toString(), otp, expiresAt);

    const isDev = this.configService.get<string>('NODE_ENV') !== 'production';
    if (isDev) {
      console.log(`[DEV OTP] Password reset for ${dto.email}: ${otp} (expires in 15 min)`);
    }

    return {
      message: 'If the email exists, a reset OTP has been sent.',
      ...(isDev ? { devOtp: otp } : {}),
    };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const user = await this.usersService.findByEmailWithResetFields(dto.email);
    if (!user || !user.passwordResetOtp || !user.passwordResetExpires) {
      throw new BadRequestException('Invalid or expired OTP.');
    }

    if (user.passwordResetExpires.getTime() < Date.now()) {
      throw new BadRequestException('OTP has expired. Request a new one.');
    }

    if (user.passwordResetOtp !== dto.otp) {
      throw new BadRequestException('Invalid or expired OTP.');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.usersService.updatePassword(user._id.toString(), passwordHash);

    return { message: 'Password reset successfully.' };
  }

  private async generateTokens(userId: string, payload: { email: string; role: string }) {
    const accessToken = this.jwtService.sign(
      { sub: userId, ...payload },
      {
        secret: this.configService.get<string>('JWT_SECRET') || 'dev-secret',
        expiresIn: (this.configService.get<string>('JWT_EXPIRES_IN') || '15m') as any,
      },
    );

    const refreshToken = this.jwtService.sign(
      { sub: userId },
      {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET') || 'dev-refresh-secret',
        expiresIn: (this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d') as any,
      },
    );

    return {
      accessToken,
      refreshToken,
    };
  }
}
