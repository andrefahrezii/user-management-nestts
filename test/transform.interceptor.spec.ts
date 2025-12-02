import { Test, TestingModule } from "@nestjs/testing";
import { TransformInterceptor } from "../src/common/interceptors/transform.interceptor";
import { ExecutionContext, CallHandler } from "@nestjs/common";
import { of } from "rxjs";

describe("TransformInterceptor", () => {
  let interceptor: TransformInterceptor<any>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TransformInterceptor],
    }).compile();

    interceptor = module.get<TransformInterceptor<any>>(TransformInterceptor);
  });

  it("should be defined", () => {
    expect(interceptor).toBeDefined();
  });

  describe("intercept", () => {
    it("should transform response with statusCode, timestamp, and data", (done) => {
      const mockRequest = {
        method: "GET",
        url: "/api/users",
      };

      const mockResponse = {
        statusCode: 200,
      };

      const mockGetRequest = jest.fn().mockReturnValue(mockRequest);
      const mockGetResponse = jest.fn().mockReturnValue(mockResponse);
      const mockHttpArgumentsHost = jest.fn().mockReturnValue({
        getRequest: mockGetRequest,
        getResponse: mockGetResponse,
      });

      const context = {
        switchToHttp: mockHttpArgumentsHost,
        getClass: jest.fn(),
        getHandler: jest.fn(),
        getArgs: jest.fn(),
        getArgByIndex: jest.fn(),
        switchToRpc: jest.fn(),
        switchToWs: jest.fn(),
        getType: jest.fn(),
      } as unknown as ExecutionContext;

      const testData = { id: "123", name: "Test User" };
      const next: CallHandler = {
        handle: () => of(testData),
      };

      interceptor.intercept(context, next).subscribe({
        next: (value: any) => {
          expect(value).toHaveProperty("statusCode", 200);
          expect(value).toHaveProperty("timestamp");
          expect(value).toHaveProperty("data", testData);
          expect(typeof value.timestamp).toBe("string");
          expect(new Date(value.timestamp).toString()).not.toBe("Invalid Date");
          done();
        },
      });
    });

    it("should handle different status codes", (done) => {
      const mockResponse = {
        statusCode: 201,
      };

      const mockGetResponse = jest.fn().mockReturnValue(mockResponse);
      const mockHttpArgumentsHost = jest.fn().mockReturnValue({
        getRequest: jest.fn(),
        getResponse: mockGetResponse,
      });

      const context = {
        switchToHttp: mockHttpArgumentsHost,
        getClass: jest.fn(),
        getHandler: jest.fn(),
        getArgs: jest.fn(),
        getArgByIndex: jest.fn(),
        switchToRpc: jest.fn(),
        switchToWs: jest.fn(),
        getType: jest.fn(),
      } as unknown as ExecutionContext;

      const testData = { message: "Created" };
      const next: CallHandler = {
        handle: () => of(testData),
      };

      interceptor.intercept(context, next).subscribe({
        next: (value: any) => {
          expect(value.statusCode).toBe(201);
          expect(value.data).toEqual(testData);
          done();
        },
      });
    });

    it("should handle empty data", (done) => {
      const mockResponse = {
        statusCode: 200,
      };

      const mockGetResponse = jest.fn().mockReturnValue(mockResponse);
      const mockHttpArgumentsHost = jest.fn().mockReturnValue({
        getRequest: jest.fn(),
        getResponse: mockGetResponse,
      });

      const context = {
        switchToHttp: mockHttpArgumentsHost,
        getClass: jest.fn(),
        getHandler: jest.fn(),
        getArgs: jest.fn(),
        getArgByIndex: jest.fn(),
        switchToRpc: jest.fn(),
        switchToWs: jest.fn(),
        getType: jest.fn(),
      } as unknown as ExecutionContext;

      const next: CallHandler = {
        handle: () => of(null),
      };

      interceptor.intercept(context, next).subscribe({
        next: (value: any) => {
          expect(value.statusCode).toBe(200);
          expect(value.data).toBeNull();
          expect(value).toHaveProperty("timestamp");
          done();
        },
      });
    });
  });
});
