import { Test, TestingModule } from "@nestjs/testing";
import { UsersService } from "../src/users/users.service";
import { EntityManager } from "typeorm";
import { getEntityManagerToken } from "@nestjs/typeorm";
import { NotFoundException, ConflictException } from "@nestjs/common";
import Redis from "ioredis";

describe("UsersService", () => {
  let service: UsersService;
  let entityManager: jest.Mocked<EntityManager>;
  let redis: jest.Mocked<Redis>;

  const mockUser = {
    id: "123e4567-e89b-12d3-a456-426614174000",
    full_name: "John Doe",
    email: "john@example.com",
    phone: "081234567890",
    created_at: new Date(),
    updated_at: new Date(),
    deleted_at: null,
  };

  const mockAddress = {
    street: "Jl. Sudirman No. 1",
    city: "Jakarta",
    postal_code: "10110",
  };

  const mockRoles = [{ name: "admin" }, { name: "editor" }];

  beforeEach(async () => {
    entityManager = {
      query: jest.fn(),
    } as any;

    redis = {
      get: jest.fn(),
      set: jest.fn(),
      keys: jest.fn(),
      del: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getEntityManagerToken(),
          useValue: entityManager,
        },
        {
          provide: "REDIS",
          useValue: redis,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("create", () => {
    it("should create a new user successfully", async () => {
      const dto = {
        full_name: "John Doe",
        email: "john@example.com",
        phone: "081234567890",
      };

      entityManager.query.mockResolvedValue([[{ id: mockUser.id }]]);

      const result = await service.create(dto);

      expect(result).toEqual({
        id: mockUser.id,
        message: "User created successfully",
      });
      expect(entityManager.query).toHaveBeenCalledWith(
        "CALL sp_create_user(?, ?, ?);",
        [dto.full_name, dto.email, dto.phone]
      );
    });

    it("should throw ConflictException when email already exists", async () => {
      const dto = {
        full_name: "John Doe",
        email: "john@example.com",
        phone: "081234567890",
      };

      const error: any = new Error("Duplicate entry");
      error.code = "ER_DUP_ENTRY";
      entityManager.query.mockRejectedValue(error);

      await expect(service.create(dto)).rejects.toThrow(ConflictException);
    });

    it("should handle create without phone number", async () => {
      const dto = {
        full_name: "John Doe",
        email: "john@example.com",
      };

      entityManager.query.mockResolvedValue([[{ id: mockUser.id }]]);

      const result = await service.create(dto as any);

      expect(result).toEqual({
        id: mockUser.id,
        message: "User created successfully",
      });
      expect(entityManager.query).toHaveBeenCalledWith(
        "CALL sp_create_user(?, ?, ?);",
        [dto.full_name, dto.email, null]
      );
    });

    it("should throw InternalServerErrorException when no ID returned", async () => {
      const dto = {
        full_name: "John Doe",
        email: "john@example.com",
        phone: "081234567890",
      };

      entityManager.query.mockResolvedValue([[]]);

      await expect(service.create(dto)).rejects.toThrow(
        "Failed to create user"
      );
    });

    it("should throw InternalServerErrorException for other database errors", async () => {
      const dto = {
        full_name: "John Doe",
        email: "john@example.com",
        phone: "081234567890",
      };

      const error: any = new Error("Database error");
      error.code = "ER_UNKNOWN";
      entityManager.query.mockRejectedValue(error);

      await expect(service.create(dto)).rejects.toThrow(
        "Failed to create user"
      );
    });
  });

  describe("findOne", () => {
    it("should return user from cache if available", async () => {
      const userId = mockUser.id;
      const cached = JSON.stringify({
        id: mockUser.id,
        full_name: mockUser.full_name,
        email: mockUser.email,
      });

      redis.get.mockResolvedValue(cached);

      const result = await service.findOne(userId, false, false);

      expect(result).toEqual(JSON.parse(cached));
      expect(redis.get).toHaveBeenCalledWith(`USER_DETAIL:${userId}:A0:R0`);
      expect(entityManager.query).not.toHaveBeenCalled();
    });

    it("should return user from database and cache it", async () => {
      const userId = mockUser.id;
      redis.get.mockResolvedValue(null);
      entityManager.query.mockResolvedValue([[mockUser]]);

      const result = await service.findOne(userId, false, false);

      expect(result).toEqual({
        id: mockUser.id,
        full_name: mockUser.full_name,
        email: mockUser.email,
      });
      expect(entityManager.query).toHaveBeenCalledWith("CALL sp_get_user(?);", [
        userId,
      ]);
      expect(redis.set).toHaveBeenCalled();
    });

    it("should include address when requested", async () => {
      const userId = mockUser.id;
      redis.get.mockResolvedValue(null);
      entityManager.query
        .mockResolvedValueOnce([[mockUser]])
        .mockResolvedValueOnce([[mockAddress]]);

      const result = await service.findOne(userId, true, false);

      expect(result.address).toEqual(mockAddress);
      expect(entityManager.query).toHaveBeenCalledWith(
        "CALL sp_get_address_by_user(?);",
        [userId]
      );
    });

    it("should include roles when requested", async () => {
      const userId = mockUser.id;
      redis.get.mockResolvedValue(null);
      entityManager.query
        .mockResolvedValueOnce([[mockUser]])
        .mockResolvedValueOnce([mockRoles]);

      const result = await service.findOne(userId, false, true);

      expect(result.roles).toEqual(["admin", "editor"]);
      expect(entityManager.query).toHaveBeenCalledWith(
        "CALL sp_get_roles_by_user(?);",
        [userId]
      );
    });

    it("should throw NotFoundException when user not found", async () => {
      const userId = "non-existent-id";
      redis.get.mockResolvedValue(null);
      entityManager.query.mockResolvedValue([[]]);

      await expect(service.findOne(userId, false, false)).rejects.toThrow(
        NotFoundException
      );
    });

    it("should handle redis get error gracefully", async () => {
      const userId = mockUser.id;
      redis.get.mockRejectedValue(new Error("Redis connection failed"));
      entityManager.query.mockResolvedValue([[mockUser]]);

      const result = await service.findOne(userId, false, false);

      expect(result).toEqual({
        id: mockUser.id,
        full_name: mockUser.full_name,
        email: mockUser.email,
      });
      expect(entityManager.query).toHaveBeenCalledWith("CALL sp_get_user(?);", [
        userId,
      ]);
    });

    it("should handle redis set error gracefully", async () => {
      const userId = mockUser.id;
      redis.get.mockResolvedValue(null);
      redis.set.mockRejectedValue(new Error("Redis set failed"));
      entityManager.query.mockResolvedValue([[mockUser]]);

      const result = await service.findOne(userId, false, false);

      expect(result).toEqual({
        id: mockUser.id,
        full_name: mockUser.full_name,
        email: mockUser.email,
      });
    });

    it("should handle missing address gracefully", async () => {
      const userId = mockUser.id;
      redis.get.mockResolvedValue(null);
      entityManager.query
        .mockResolvedValueOnce([[mockUser]])
        .mockResolvedValueOnce([[]]);

      const result = await service.findOne(userId, true, false);

      expect(result.address).toBeUndefined();
    });

    it("should handle empty roles array", async () => {
      const userId = mockUser.id;
      redis.get.mockResolvedValue(null);
      entityManager.query
        .mockResolvedValueOnce([[mockUser]])
        .mockResolvedValueOnce([[]]);

      const result = await service.findOne(userId, false, true);

      expect(result.roles).toEqual([]);
    });

    it("should include both address and roles when requested", async () => {
      const userId = mockUser.id;
      redis.get.mockResolvedValue(null);
      entityManager.query
        .mockResolvedValueOnce([[mockUser]])
        .mockResolvedValueOnce([[mockAddress]])
        .mockResolvedValueOnce([mockRoles]);

      const result = await service.findOne(userId, true, true);

      expect(result.address).toEqual(mockAddress);
      expect(result.roles).toEqual(["admin", "editor"]);
    });
  });

  describe("findAll", () => {
    it("should return paginated list of users", async () => {
      const users = [
        { id: "1", full_name: "User 1", email: "user1@example.com" },
        { id: "2", full_name: "User 2", email: "user2@example.com" },
      ];
      entityManager.query.mockResolvedValue([users]);

      const result = await service.findAll(1, 10);

      expect(result).toEqual({
        data: users,
        meta: {
          page: 1,
          limit: 10,
          total: 2,
        },
      });
      expect(entityManager.query).toHaveBeenCalledWith(
        "CALL sp_list_users(?, ?);",
        [0, 10]
      );
    });

    it("should handle empty results", async () => {
      entityManager.query.mockResolvedValue([[]]);

      const result = await service.findAll(1, 10);

      expect(result).toEqual({
        data: [],
        meta: {
          page: 1,
          limit: 10,
          total: 0,
        },
      });
    });

    it("should calculate correct offset for different pages", async () => {
      entityManager.query.mockResolvedValue([[]]);

      await service.findAll(3, 20);

      expect(entityManager.query).toHaveBeenCalledWith(
        "CALL sp_list_users(?, ?);",
        [40, 20]
      );
    });
  });

  describe("update", () => {
    it("should update user successfully", async () => {
      const userId = mockUser.id;
      const dto = {
        full_name: "Jane Doe",
        email: "jane@example.com",
      };

      entityManager.query
        .mockResolvedValueOnce([[mockUser]])
        .mockResolvedValueOnce([[]]);
      redis.keys.mockResolvedValue([
        `USER_DETAIL:${userId}:A0:R0`,
        `USER_DETAIL:${userId}:A1:R0`,
      ]);
      redis.del.mockResolvedValue(2);

      const result = await service.update(userId, dto);

      expect(result).toEqual({ message: "User updated successfully" });
      expect(entityManager.query).toHaveBeenCalledWith(
        "CALL sp_update_user(?, ?, ?, ?);",
        [userId, dto.full_name, dto.email, mockUser.phone]
      );
    });

    it("should throw NotFoundException when user not found", async () => {
      const userId = "non-existent-id";
      const dto = { full_name: "Jane Doe" };

      entityManager.query.mockResolvedValue([[]]);

      await expect(service.update(userId, dto)).rejects.toThrow(
        NotFoundException
      );
    });

    it("should throw ConflictException when updating to existing email", async () => {
      const userId = mockUser.id;
      const dto = {
        email: "existing@example.com",
      };

      const error: any = new Error("Duplicate entry");
      error.code = "ER_DUP_ENTRY";
      entityManager.query
        .mockResolvedValueOnce([[mockUser]])
        .mockRejectedValueOnce(error);

      await expect(service.update(userId, dto)).rejects.toThrow(
        ConflictException
      );
    });

    it("should throw InternalServerErrorException for other database errors on update", async () => {
      const userId = mockUser.id;
      const dto = {
        full_name: "Jane Doe",
      };

      const error: any = new Error("Database error");
      error.code = "ER_UNKNOWN";
      entityManager.query
        .mockResolvedValueOnce([[mockUser]])
        .mockRejectedValueOnce(error);

      await expect(service.update(userId, dto)).rejects.toThrow(
        "Failed to update user"
      );
    });

    it("should update only provided fields", async () => {
      const userId = mockUser.id;
      const dto = {
        full_name: "Jane Doe",
      };

      entityManager.query
        .mockResolvedValueOnce([[mockUser]])
        .mockResolvedValueOnce([[]]);
      redis.keys.mockResolvedValue([]);

      await service.update(userId, dto);

      expect(entityManager.query).toHaveBeenCalledWith(
        "CALL sp_update_user(?, ?, ?, ?);",
        [userId, dto.full_name, mockUser.email, mockUser.phone]
      );
    });

    it("should handle phone number explicitly set to null", async () => {
      const userId = mockUser.id;
      const dto = {
        phone: null,
      };

      entityManager.query
        .mockResolvedValueOnce([[mockUser]])
        .mockResolvedValueOnce([[]]);
      redis.keys.mockResolvedValue([]);

      await service.update(userId, dto as any);

      expect(entityManager.query).toHaveBeenCalledWith(
        "CALL sp_update_user(?, ?, ?, ?);",
        [userId, mockUser.full_name, mockUser.email, null]
      );
    });

    it("should handle redis invalidation failure gracefully", async () => {
      const userId = mockUser.id;
      const dto = {
        full_name: "Jane Doe",
      };

      entityManager.query
        .mockResolvedValueOnce([[mockUser]])
        .mockResolvedValueOnce([[]]);
      redis.keys.mockRejectedValue(new Error("Redis keys failed"));

      const result = await service.update(userId, dto);

      expect(result).toEqual({ message: "User updated successfully" });
    });
  });

  describe("remove", () => {
    it("should soft delete user successfully", async () => {
      const userId = mockUser.id;

      entityManager.query
        .mockResolvedValueOnce([[mockUser]])
        .mockResolvedValueOnce([[]]);
      redis.keys.mockResolvedValue([`USER_DETAIL:${userId}:A0:R0`]);
      redis.del.mockResolvedValue(1);

      const result = await service.remove(userId);

      expect(result).toEqual({ message: "User deleted successfully" });
      expect(entityManager.query).toHaveBeenCalledWith(
        "CALL sp_soft_delete_user(?);",
        [userId]
      );
    });

    it("should throw NotFoundException when user not found", async () => {
      const userId = "non-existent-id";
      entityManager.query.mockResolvedValue([[]]);

      await expect(service.remove(userId)).rejects.toThrow(NotFoundException);
    });

    it("should handle redis invalidation with no keys to delete", async () => {
      const userId = mockUser.id;

      entityManager.query
        .mockResolvedValueOnce([[mockUser]])
        .mockResolvedValueOnce([[]]);
      redis.keys.mockResolvedValue([]);

      const result = await service.remove(userId);

      expect(result).toEqual({ message: "User deleted successfully" });
      expect(redis.del).not.toHaveBeenCalled();
    });

    it("should handle redis invalidation error gracefully", async () => {
      const userId = mockUser.id;

      entityManager.query
        .mockResolvedValueOnce([[mockUser]])
        .mockResolvedValueOnce([[]]);
      redis.keys.mockRejectedValue(new Error("Redis error"));

      const result = await service.remove(userId);

      expect(result).toEqual({ message: "User deleted successfully" });
    });
  });
});
