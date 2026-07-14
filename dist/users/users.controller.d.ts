import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { RegisterPushTokenDto } from './dto/register-push-token.dto';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
export declare class UsersController {
    private readonly usersService;
    constructor(usersService: UsersService);
    getProfile(user: JwtPayload): Promise<any>;
    updateProfile(user: JwtPayload, dto: UpdateProfileDto): Promise<any>;
    registerPushToken(user: JwtPayload, dto: RegisterPushTokenDto): Promise<{
        message: string;
    }>;
}
