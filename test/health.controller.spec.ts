import { Test, TestingModule } from "@nestjs/testing";
import { HealthController } from "../src/health/health.controller";

describe("HealthController", () => {
  let controller: HealthController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });

  describe("check", () => {
    it("should return health status", () => {
      const result = controller.check();

      expect(result).toHaveProperty("status", "ok");
      expect(result).toHaveProperty("timestamp");
      expect(result).toHaveProperty("uptime");
      expect(typeof result.uptime).toBe("number");
      expect(result.uptime).toBeGreaterThanOrEqual(0);
    });

    it("should return increasing uptime on subsequent calls", async () => {
      const result1 = controller.check();

      await new Promise((resolve) => setTimeout(resolve, 100));

      const result2 = controller.check();

      expect(result2.uptime).toBeGreaterThanOrEqual(result1.uptime);
    });
  });

  describe("ready", () => {
    it("should return ready status", () => {
      const result = controller.ready();

      expect(result).toHaveProperty("status", "ready");
      expect(result).toHaveProperty("timestamp");
    });

    it("should return current timestamp", () => {
      const before = new Date();
      const result = controller.ready();
      const after = new Date();

      const resultTime = new Date(result.timestamp);

      expect(resultTime.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(resultTime.getTime()).toBeLessThanOrEqual(after.getTime());
    });
  });

  describe("live", () => {
    it("should return live status", () => {
      const result = controller.live();

      expect(result).toHaveProperty("status", "alive");
      expect(result).toHaveProperty("timestamp");
    });

    it("should return current timestamp", () => {
      const before = new Date();
      const result = controller.live();
      const after = new Date();

      const resultTime = new Date(result.timestamp);

      expect(resultTime.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(resultTime.getTime()).toBeLessThanOrEqual(after.getTime());
    });
  });
});
