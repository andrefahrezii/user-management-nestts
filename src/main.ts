import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { ValidationPipe, Logger } from "@nestjs/common";
import { AllExceptionsFilter } from "./common/filters/all-exceptions.filter";
import { LoggingInterceptor } from "./common/interceptors/logging.interceptor";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger("Bootstrap");

  app.setGlobalPrefix("api");
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
      disableErrorMessages: false,
      validationError: {
        target: false,
        value: false,
      },
    })
  );

  app.enableCors({
    origin: process.env.CORS_ORIGIN || "*",
    credentials: true,
  });

  const config = new DocumentBuilder()
    .setTitle("User Management Service")
    .setDescription(
      `User Management API with dynamic response projection, Redis caching, and stored procedures.
      
## Features
- ✅ Dynamic response projection (includeAddress, includeRoles)
- ✅ Redis caching with 60 seconds TTL
- ✅ All database operations use Stored Procedures
- ✅ Soft delete implementation
- ✅ Input validation with class-validator
- ✅ Comprehensive error handling
- ✅ UUID for primary keys

## Cache Strategy
Cache key format: \`USER_DETAIL:{userId}:A{includeAddress}:R{includeRoles}\`
- TTL: 60 seconds
- Auto-invalidation on UPDATE/DELETE operations

## Error Codes
- **400**: Bad Request - Invalid input or validation error
- **404**: Not Found - Resource not found
- **409**: Conflict - Duplicate entry (e.g., email already exists)
- **500**: Internal Server Error - Server-side error
      `
    )
    .setVersion("1.0")
    .addTag("users", "User CRUD operations with dynamic response projection")
    .addTag("health", "Health check endpoints for monitoring")
    .setContact(
      "API Support",
      "https://example.com/support",
      "support@example.com"
    )
    .setLicense("MIT", "https://opensource.org/licenses/MIT")
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("api/docs", app, document, {
    customSiteTitle: "User Management API",
    customfavIcon: "https://nestjs.com/img/logo-small.svg",
    customCss: ".swagger-ui .topbar { display: none }",
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      filter: true,
      tagsSorter: "alpha",
      operationsSorter: "alpha",
    },
  });

  const port = process.env.PORT || 3000;
  await app.listen(port);

  logger.log(`🚀 Application is running on: http://localhost:${port}/api`);
  logger.log(`📚 Swagger documentation: http://localhost:${port}/api/docs`);
  logger.log(`🏥 Health check: http://localhost:${port}/api/health`);
  logger.log(`🔥 Environment: ${process.env.NODE_ENV || "development"}`);
}

bootstrap().catch((error) => {
  console.error("❌ Failed to start application:", error);
  process.exit(1);
});
