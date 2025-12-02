import { ExecutionContext } from "@nestjs/common";
import { User } from "../src/common/decorators/user.decorator";
import { ROUTE_ARGS_METADATA } from "@nestjs/common/constants";

describe("User Decorator", () => {
  function getParamDecoratorFactory(decorator: Function) {
    class TestDecorator {
      public test(@User() value: any) {}
    }

    const args = Reflect.getMetadata(
      ROUTE_ARGS_METADATA,
      TestDecorator,
      "test"
    );
    return args[Object.keys(args)[0]].factory;
  }

  let mockExecutionContext: ExecutionContext;

  beforeEach(() => {
    const mockRequest = {
      user: {
        id: "test-id",
        email: "test@example.com",
        name: "Test User",
      },
    };

    mockExecutionContext = {
      switchToHttp: () => ({
        getRequest: () => mockRequest,
        getResponse: jest.fn(),
        getNext: jest.fn(),
      }),
      getClass: jest.fn(),
      getHandler: jest.fn(),
      getArgs: jest.fn(),
      getArgByIndex: jest.fn(),
      switchToRpc: jest.fn(),
      switchToWs: jest.fn(),
      getType: jest.fn(),
    } as unknown as ExecutionContext;
  });

  it("should return the entire user object when no data is provided", () => {
    const factory = getParamDecoratorFactory(User);
    const result = factory(undefined, mockExecutionContext);
    expect(result).toEqual({
      id: "test-id",
      email: "test@example.com",
      name: "Test User",
    });
  });

  it("should return a specific user property when data is provided", () => {
    const factory = getParamDecoratorFactory(User);
    const result = factory("email", mockExecutionContext);
    expect(result).toBe("test@example.com");
  });

  it("should return a specific user property (id) when data is provided", () => {
    const factory = getParamDecoratorFactory(User);
    const result = factory("id", mockExecutionContext);
    expect(result).toBe("test-id");
  });

  it("should return undefined for non-existent property", () => {
    const factory = getParamDecoratorFactory(User);
    const result = factory("nonExistent", mockExecutionContext);
    expect(result).toBeUndefined();
  });

  it("should return undefined when user is not present in request", () => {
    const mockContextWithoutUser = {
      switchToHttp: () => ({
        getRequest: () => ({}),
        getResponse: jest.fn(),
        getNext: jest.fn(),
      }),
      getClass: jest.fn(),
      getHandler: jest.fn(),
      getArgs: jest.fn(),
      getArgByIndex: jest.fn(),
      switchToRpc: jest.fn(),
      switchToWs: jest.fn(),
      getType: jest.fn(),
    } as unknown as ExecutionContext;

    const factory = getParamDecoratorFactory(User);
    const result = factory(undefined, mockContextWithoutUser);
    expect(result).toBeUndefined();
  });
});
