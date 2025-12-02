import { Test, TestingModule } from "@nestjs/testing";
import { AllExceptionsFilter } from "../src/common/filters/all-exceptions.filter";
import { ArgumentsHost, HttpException, HttpStatus } from "@nestjs/common";

describe("AllExceptionsFilter", () => {
  let filter: AllExceptionsFilter;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AllExceptionsFilter],
    }).compile();

    filter = module.get<AllExceptionsFilter>(AllExceptionsFilter);
  });

  it("should be defined", () => {
    expect(filter).toBeDefined();
  });

  describe("catch", () => {
    it("should format HttpException response", () => {
      const mockJson = jest.fn();
      const mockStatus = jest.fn().mockReturnValue({ json: mockJson });
      const mockGetResponse = jest.fn().mockReturnValue({
        status: mockStatus,
      });
      const mockGetRequest = jest.fn().mockReturnValue({
        url: "/api/test",
        method: "GET",
      });
      const mockHttpArgumentsHost = jest.fn().mockReturnValue({
        getResponse: mockGetResponse,
        getRequest: mockGetRequest,
      });

      const argumentsHost = {
        switchToHttp: mockHttpArgumentsHost,
        getArgByIndex: jest.fn(),
        getArgs: jest.fn(),
        getType: jest.fn(),
        switchToRpc: jest.fn(),
        switchToWs: jest.fn(),
      } as unknown as ArgumentsHost;

      const exception = new HttpException("Test error", HttpStatus.BAD_REQUEST);

      filter.catch(exception, argumentsHost);

      expect(mockHttpArgumentsHost).toHaveBeenCalled();
      expect(mockGetResponse).toHaveBeenCalled();
      expect(mockGetRequest).toHaveBeenCalled();
      expect(mockStatus).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
      expect(mockJson).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: HttpStatus.BAD_REQUEST,
          timestamp: expect.any(String),
          path: "/api/test",
          method: "GET",
          error: expect.any(String),
          message: expect.any(String),
        })
      );
    });

    it("should handle validation errors with array messages", () => {
      const mockJson = jest.fn();
      const mockStatus = jest.fn().mockReturnValue({ json: mockJson });
      const mockGetResponse = jest.fn().mockReturnValue({
        status: mockStatus,
      });
      const mockGetRequest = jest.fn().mockReturnValue({
        url: "/api/users",
        method: "POST",
      });
      const mockHttpArgumentsHost = jest.fn().mockReturnValue({
        getResponse: mockGetResponse,
        getRequest: mockGetRequest,
      });

      const argumentsHost = {
        switchToHttp: mockHttpArgumentsHost,
        getArgByIndex: jest.fn(),
        getArgs: jest.fn(),
        getType: jest.fn(),
        switchToRpc: jest.fn(),
        switchToWs: jest.fn(),
      } as unknown as ArgumentsHost;

      const exception = new HttpException(
        {
          statusCode: HttpStatus.BAD_REQUEST,
          message: ["email must be valid", "name is required"],
          error: "Bad Request",
        },
        HttpStatus.BAD_REQUEST
      );

      filter.catch(exception, argumentsHost);

      expect(mockJson).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: HttpStatus.BAD_REQUEST,
          message: ["email must be valid", "name is required"],
        })
      );
    });

    it("should handle generic errors", () => {
      const mockJson = jest.fn();
      const mockStatus = jest.fn().mockReturnValue({ json: mockJson });
      const mockGetResponse = jest.fn().mockReturnValue({
        status: mockStatus,
      });
      const mockGetRequest = jest.fn().mockReturnValue({
        url: "/api/error",
        method: "GET",
      });
      const mockHttpArgumentsHost = jest.fn().mockReturnValue({
        getResponse: mockGetResponse,
        getRequest: mockGetRequest,
      });

      const argumentsHost = {
        switchToHttp: mockHttpArgumentsHost,
        getArgByIndex: jest.fn(),
        getArgs: jest.fn(),
        getType: jest.fn(),
        switchToRpc: jest.fn(),
        switchToWs: jest.fn(),
      } as unknown as ArgumentsHost;

      const exception = new Error("Generic error");

      filter.catch(exception, argumentsHost);

      expect(mockStatus).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
      expect(mockJson).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          timestamp: expect.any(String),
          path: "/api/error",
          method: "GET",
          error: "Internal Server Error",
          message: "Generic error",
        })
      );
    });
  });
});
