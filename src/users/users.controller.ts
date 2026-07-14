import { Controller, Get, Patch, Post, Body, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { RegisterPushTokenDto } from './dto/register-push-token.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';

@ApiTags('Users')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current user profile' })
  async getProfile(@CurrentUser() user: JwtPayload) {
    const profile = await this.usersService.findById(user.sub);
    if (!profile) {
      return null;
    }
    const obj = profile.toObject();
    delete obj.passwordHash;
    return obj;
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update current user profile / vehicle' })
  async updateProfile(@CurrentUser() user: JwtPayload, @Body() dto: UpdateProfileDto) {
    const updated = await this.usersService.update(user.sub, dto);
    if (!updated) {
      return null;
    }
    const obj = updated.toObject();
    delete obj.passwordHash;
    return obj;
  }

  @Post('me/push-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Register or update FCM/Expo push token' })
  async registerPushToken(
    @CurrentUser() user: JwtPayload,
    @Body() dto: RegisterPushTokenDto,
  ) {
    await this.usersService.updatePushToken(user.sub, dto.token, dto.type);
    return { message: 'Push token updated successfully.' };
  }
}
