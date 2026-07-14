import { IsString, IsNotEmpty, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterPushTokenDto {
  @ApiProperty({
    description: 'The push token received from Expo or Firebase',
    example: 'ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]',
  })
  @IsString()
  @IsNotEmpty()
  token: string;

  @ApiProperty({
    description: 'The type of push token (fcm or expo)',
    enum: ['fcm', 'expo'],
    example: 'expo',
  })
  @IsEnum(['fcm', 'expo'], {
    message: 'type must be either fcm or expo',
  })
  @IsNotEmpty()
  type: 'fcm' | 'expo';
}
