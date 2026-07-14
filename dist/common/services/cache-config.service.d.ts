import { CacheOptionsFactory, CacheModuleOptions } from '@nestjs/cache-manager';
import { ConfigService } from '@nestjs/config';
export declare class CacheConfigService implements CacheOptionsFactory {
    private readonly configService;
    private readonly logger;
    constructor(configService: ConfigService);
    createCacheOptions(): Promise<CacheModuleOptions>;
}
