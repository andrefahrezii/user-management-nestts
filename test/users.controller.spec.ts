import { Test, TestingModule } from "@nestjs/testing";
import { UsersController } from "../src/users/users.controller";
import { UsersService } from "../src/users/users.service";

describe("UsersController", () => {
  let controller: UsersController;
  let service: UsersService;

  const mockUsersService = {
    create: jest.fn(),
    findOne: jest.fn(),
    findAll: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
    service = module.get<UsersService>(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });

  describe("create", () => {
    it("should create a user", async () => {
      const createUserDto = {
        full_name: "Test User",
        email: "test@example.com",
        phone: "081234567890",
      };

      const expectedResult = {
        id: "test-uuid",
        message: "User created successfully",
      };

      mockUsersService.create.mockResolvedValue(expectedResult);

      const result = await controller.create(createUserDto);

      expect(result).toEqual(expectedResult);
      expect(service.create).toHaveBeenCalledWith(createUserDto);
    });
  });

  describe("findOne", () => {
    it("should find a user without includes", async () => {
      const userId = "test-uuid";
      const expectedResult = {
        id: userId,
        full_name: "Test User",
        email: "test@example.com",
      };

      mockUsersService.findOne.mockResolvedValue(expectedResult);

      const result = await controller.findOne(userId, undefined, undefined);

      expect(result).toEqual(expectedResult);
      expect(service.findOne).toHaveBeenCalledWith(userId, false, false);
    });

    it("should find a user with address", async () => {
      const userId = "test-uuid";
      const expectedResult = {
        id: userId,
        full_name: "Test User",
        email: "test@example.com",
        address: {
          street: "Test Street",
          city: "Test City",
          postal_code: "12345",
        },
      };

      mockUsersService.findOne.mockResolvedValue(expectedResult);

      const result = await controller.findOne(userId, "true", undefined);

      expect(result).toEqual(expectedResult);
      expect(service.findOne).toHaveBeenCalledWith(userId, true, false);
    });

    it("should find a user with roles", async () => {
      const userId = "test-uuid";
      const expectedResult = {
        id: userId,
        full_name: "Test User",
        email: "test@example.com",
        roles: ["admin", "user"],
      };

      mockUsersService.findOne.mockResolvedValue(expectedResult);

      const result = await controller.findOne(userId, undefined, "true");

      expect(result).toEqual(expectedResult);
      expect(service.findOne).toHaveBeenCalledWith(userId, false, true);
    });

    it("should find a user with both address and roles", async () => {
      const userId = "test-uuid";
      const expectedResult = {
        id: userId,
        full_name: "Test User",
        email: "test@example.com",
        address: {
          street: "Test Street",
          city: "Test City",
          postal_code: "12345",
        },
        roles: ["admin", "user"],
      };

      mockUsersService.findOne.mockResolvedValue(expectedResult);

      const result = await controller.findOne(userId, "true", "true");

      expect(result).toEqual(expectedResult);
      expect(service.findOne).toHaveBeenCalledWith(userId, true, true);
    });
  });

  describe("findAll", () => {
    it("should return paginated users with default values", async () => {
      const expectedResult = {
        data: [],
        meta: { page: 1, limit: 10, total: 0 },
      };

      mockUsersService.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll(1, 10);

      expect(result).toEqual(expectedResult);
      expect(service.findAll).toHaveBeenCalledWith(1, 10);
    });

    it("should return paginated users with custom pagination", async () => {
      const expectedResult = {
        data: [],
        meta: { page: 2, limit: 20, total: 0 },
      };

      mockUsersService.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll(2, 20);

      expect(result).toEqual(expectedResult);
      expect(service.findAll).toHaveBeenCalledWith(2, 20);
    });
  });

  describe("update", () => {
    it("should update a user", async () => {
      const userId = "test-uuid";
      const updateUserDto = {
        full_name: "Updated Name",
        email: "updated@example.com",
      };

      const expectedResult = {
        message: "User updated successfully",
      };

      mockUsersService.update.mockResolvedValue(expectedResult);

      const result = await controller.update(userId, updateUserDto);

      expect(result).toEqual(expectedResult);
      expect(service.update).toHaveBeenCalledWith(userId, updateUserDto);
    });
  });

  describe("remove", () => {
    it("should soft delete a user", async () => {
      const userId = "test-uuid";
      const expectedResult = {
        message: "User deleted successfully",
      };

      mockUsersService.remove.mockResolvedValue(expectedResult);

      const result = await controller.remove(userId);

      expect(result).toEqual(expectedResult);
      expect(service.remove).toHaveBeenCalledWith(userId);
    });
  });
});
