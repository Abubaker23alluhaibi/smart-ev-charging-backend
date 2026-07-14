"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var CacheConfigService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.CacheConfigService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const cache_manager_redis_yet_1 = require("cache-manager-redis-yet");
let CacheConfigService = CacheConfigService_1 = class CacheConfigService {
    configService;
    logger = new common_1.Logger(CacheConfigService_1.name);
    constructor(configService) {
        this.configService = configService;
    }
    async createCacheOptions() {
        const host = this.configService.get('REDIS_HOST');
        const port = this.configService.get('REDIS_PORT') || 6379;
        const memoryOnly = { ttl: 60_000 };
        if (!host || host === '' || process.env.NODE_ENV === 'test') {
            this.logger.log('Using in-memory caching (no Redis / test mode).');
            return memoryOnly;
        }
        try {
            this.logger.log(`Initializing Redis store at ${host}:${port}...`);
            const store = await Promise.race([
                (0, cache_manager_redis_yet_1.redisStore)({
                    socket: {
                        host,
                        port: Number(port),
                        connectTimeout: 2000,
                        reconnectStrategy: false,
                    },
                    ttl: 60_000,
                }),
                new Promise((_, reject) => setTimeout(() => reject(new Error('Redis connect timeout')), 2500)),
            ]);
            this.logger.log('Redis Cache store created.');
            return { store };
        }
        catch (err) {
            this.logger.warn(`Failed to connect to Redis. Falling back to in-memory caching. (${err instanceof Error ? err.message : err})`);
            return memoryOnly;
        }
    }
};
exports.CacheConfigService = CacheConfigService;
exports.CacheConfigService = CacheConfigService = CacheConfigService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], CacheConfigService);
//# sourceMappingURL=cache-config.service.js.map