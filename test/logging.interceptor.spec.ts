import { Test, TestingModule } from "@nestjs/testing";
import { LoggingInterceptor } from "../src/common/interceptors/logging.interceptor";
import { ExecutionContext, CallHandler } from "@nestjs/common";
import { of, throwError } from "rxjs";

describe("LoggingInterceptor", () => {
  let interceptor: LoggingInterceptor;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LoggingInterceptor],
    }).compile();

    interceptor = module.get<LoggingInterceptor>(LoggingInterceptor);
  });

  it("should be defined", () => {
    expect(interceptor).toBeDefined();
  });

  describe("intercept", () => {
    it("should log request and response successfully", (done) => {
      const mockRequest = {
        method: "GET",
        url: "/api/users",
        body: { test: "data" },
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

      const next: CallHandler = {
        handle: () => of({ data: "test response" }),
      };

      const logSpy = jest.spyOn(console, "log").mockImplementation();

      interceptor.intercept(context, next).subscribe({
        next: (value) => {
          expect(value).toEqual({ data: "test response" });
          expect(mockHttpArgumentsHost).toHaveBeenCalled();
          expect(mockGetRequest).toHaveBeenCalled();
          done();
        },
      });

      logSpy.mockRestore();
    });

    it("should handle errors and log them", (done) => {
      const mockRequest = {
        method: "POST",
        url: "/api/users",
        body: {},
      };

      const mockResponse = {
        statusCode: 400,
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

      const error = new Error("Test error");
      const next: CallHandler = {
        handle: () => throwError(() => error),
      };

      interceptor.intercept(context, next).subscribe({
        error: (err) => {
          expect(err).toBe(error);
          done();
        },
      });
    });
  });
});
