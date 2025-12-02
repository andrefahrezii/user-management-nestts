import { Controller, Get } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiOkResponse } from "@nestjs/swagger";

@ApiTags("health")
@Controller("health")
export class HealthController {
  @Get()
  @ApiOperation({ summary: "Health check endpoint" })
  @ApiOkResponse({ description: "Service is healthy" })
  check() {
    return {
      status: "ok",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    };
  }

  @Get("ready")
  @ApiOperation({ summary: "Readiness check" })
  @ApiOkResponse({ description: "Service is ready" })
  ready() {
    return {
      status: "ready",
      timestamp: new Date().toISOString(),
    };
  }

  @Get("live")
  @ApiOperation({ summary: "Liveness check" })
  @ApiOkResponse({ description: "Service is alive" })
  live() {
    return {
      status: "alive",
      timestamp: new Date().toISOString(),
    };
  }
}
