import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { UsersModule } from "./users/users.module";
import { HealthModule } from "./health/health.module";
import { ConfigModule } from "@nestjs/config";
import { RedisModule } from "./redis/redis.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ".env",
    }),
    TypeOrmModule.forRoot({
      type: "mysql",
      host: process.env.MYSQL_HOST || "localhost",
      port: parseInt(process.env.MYSQL_PORT || "3306"),
      username: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD,
      database: process.env.MYSQL_DATABASE,
      entities: [__dirname + "/**/*.entity{.ts,.js}"],
      synchronize: false,
      logging: process.env.NODE_ENV === "development",
    }),
    RedisModule,
    UsersModule,
    HealthModule,
  ],
})
export class AppModule {}
