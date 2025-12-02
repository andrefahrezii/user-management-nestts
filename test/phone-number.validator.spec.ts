import { IsPhoneNumber } from "../src/common/validators/phone-number.validator";
import { validate } from "class-validator";

class TestDto {
  @IsPhoneNumber()
  phone: string;
}

describe("IsPhoneNumber", () => {
  it("should validate Indonesian phone numbers starting with 08", async () => {
    const dto = new TestDto();
    dto.phone = "081234567890";

    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it("should validate Indonesian phone numbers starting with +62", async () => {
    const dto = new TestDto();
    dto.phone = "+6281234567890";

    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it("should reject invalid phone numbers", async () => {
    const dto = new TestDto();
    dto.phone = "1234567890";

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].constraints).toHaveProperty("isPhoneNumber");
  });

  it("should reject phone numbers with invalid format", async () => {
    const dto = new TestDto();
    dto.phone = "08123";

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it("should accept phone numbers starting with 62 (without plus)", async () => {
    const dto = new TestDto();
    dto.phone = "6281234567890";

    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it("should handle empty phone numbers", async () => {
    const dto = new TestDto();
    dto.phone = "";

    const errors = await validate(dto);
    expect(errors.length).toBe(0); // Empty is allowed
  });

  it("should reject very short phone numbers", async () => {
    const dto = new TestDto();
    dto.phone = "08123";

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it("should reject phone numbers with letters", async () => {
    const dto = new TestDto();
    dto.phone = "081234ABC890";

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it("should handle null phone numbers", async () => {
    const dto = new TestDto();
    dto.phone = null as any;

    const errors = await validate(dto);
    expect(errors.length).toBe(0); // Null/undefined is allowed
  });

  it("should reject non-string phone numbers", async () => {
    const dto = new TestDto();
    dto.phone = 12345 as any;

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });
});
