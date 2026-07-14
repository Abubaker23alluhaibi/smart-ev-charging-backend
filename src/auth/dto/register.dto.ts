import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength, IsEnum, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole, ConnectorType } from '../../users/schemas/user.schema';

export class VehicleDto {
  @ApiProperty({ example: 'Tesla', description: 'Make of the electric vehicle' })
  @IsString()
  @IsNotEmpty()
  make: string;

  @ApiProperty({ example: 'Model Y', description: 'Model of the electric vehicle' })
  @IsString()
  @IsNotEmpty()
  model: string;

  @ApiProperty({ enum: ConnectorType, example: ConnectorType.CCS2, description: 'Type of vehicle connector' })
  @IsEnum(ConnectorType)
  connectorType: ConnectorType;
}

export class RegisterDto {
  @ApiProperty({ example: 'driver@example.com', description: 'Unique email address' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Password123!', description: 'Minimum 8 characters password', minLength: 8 })
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long.' })
  password: string;

  @ApiProperty({ example: 'John Doe', description: 'User full name' })
  @IsString()
  @IsNotEmpty()
  fullName: string;

  @ApiPropertyOptional({ enum: UserRole, default: UserRole.DRIVER, description: 'User role type' })
  @IsEnum(UserRole)
  @IsOptional()
  role?: UserRole;

  @ApiPropertyOptional({ example: '+9647701234567', description: 'Optional phone number' })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({ type: () => VehicleDto, description: 'Optional vehicle details (for DRIVER role)' })
  @IsOptional()
  @ValidateNested()
  @Type(() => VehicleDto)
  vehicle?: VehicleDto;
}
