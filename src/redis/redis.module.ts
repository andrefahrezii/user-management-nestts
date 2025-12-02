import { Module, Global, OnModuleDestroy, Inject } from "@nestjs/common";
import Redis from "ioredis";

@Global()
@Module({
  providers: [
    {
      provide: "REDIS",
      useFactory: () => {
        const redis = new Redis({
          host: process.env.REDIS_HOST || "localhost",
          port: parseInt(process.env.REDIS_PORT || "6379"),
          maxRetriesPerRequest: 3,
          retryStrategy: (times) => {
            if (times > 3) {
              return null;
            }
            return Math.min(times * 200, 1000);
          },
        });

        redis.on("error", (err) => {
          console.error("Redis connection error:", err);
        });

        redis.on("connect", () => {
          console.log("✓ Redis connected successfully");
        });

        return redis;
      },
    },
  ],
  exports: ["REDIS"],
})
export class RedisModule implements OnModuleDestroy {
  constructor(@Inject("REDIS") private readonly redis: Redis) {}

  async onModuleDestroy() {
    await this.redis.quit();
  }
}
