import { CacheOptionsFactory, CacheModuleOptions } from '@nestjs/cache-manager';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { redisStore } from 'cache-manager-redis-yet';

@Injectable()
export class CacheConfigService implements CacheOptionsFactory {
  private readonly logger = new Logger(CacheConfigService.name);

  constructor(private readonly configService: ConfigService) {}

  async createCacheOptions(): Promise<CacheModuleOptions> {
    const host = this.configService.get<string>('REDIS_HOST');
    const port = this.configService.get<number>('REDIS_PORT') || 6379;
    const memoryOnly: CacheModuleOptions = { ttl: 60_000 };

    if (!host || host === '' || process.env.NODE_ENV === 'test') {
      this.logger.log('Using in-memory caching (no Redis / test mode).');
      return memoryOnly;
    }

    try {
      this.logger.log(`Initializing Redis store at ${host}:${port}...`);
      const store = await Promise.race([
        redisStore({
          socket: {
            host,
            port: Number(port),
            connectTimeout: 2000,
            reconnectStrategy: false,
          },
          ttl: 60_000,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Redis connect timeout')), 2500),
        ),
      ]);

      this.logger.log('Redis Cache store created.');
      return { store };
    } catch (err) {
      this.logger.warn(
        `Failed to connect to Redis. Falling back to in-memory caching. (${
          err instanceof Error ? err.message : err
        })`,
      );
      return memoryOnly;
    }
  }
}
