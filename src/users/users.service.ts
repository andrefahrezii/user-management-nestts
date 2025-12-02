import {
  Injectable,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
  Inject,
  Logger,
} from "@nestjs/common";
import { InjectEntityManager } from "@nestjs/typeorm";
import { EntityManager } from "typeorm";
import Redis from "ioredis";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";

@Injectable()
export class UsersService {
  private readonly redis: Redis;
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectEntityManager() private readonly manager: EntityManager,
    @Inject("REDIS") redisClient: Redis
  ) {
    this.redis = redisClient;
  }

  /**
   * Generate Redis cache key based on user ID and include flags
   */
  private cacheKey(
    id: string,
    includeAddress: boolean,
    includeRoles: boolean
  ): string {
    return `USER_DETAIL:${id}:A${includeAddress ? 1 : 0}:R${
      includeRoles ? 1 : 0
    }`;
  }

  /**
   * Create a new user
   */
  async create(dto: CreateUserDto) {
    try {
      const res: any = await this.manager.query(
        "CALL sp_create_user(?, ?, ?);",
        [dto.full_name, dto.email, dto.phone || null]
      );

      const id = res?.[0]?.[0]?.id;
      if (!id) {
        throw new InternalServerErrorException("Failed to create user");
      }

      this.logger.log(`User created with ID: ${id}`);
      return { id, message: "User created successfully" };
    } catch (e: any) {
      if (e.code === "ER_DUP_ENTRY") {
        throw new ConflictException("Email already exists");
      }
      this.logger.error(`Error creating user: ${e.message}`, e.stack);
      throw new InternalServerErrorException("Failed to create user");
    }
  }

  /**
   * Find user by ID with optional address and roles
   * Result is cached in Redis for 60 seconds
   */
  async findOne(id: string, includeAddress = false, includeRoles = false) {
    const key = this.cacheKey(id, includeAddress, includeRoles);

    try {
      const cached = await this.redis.get(key);
      if (cached) {
        this.logger.debug(`Cache hit for key: ${key}`);
        return JSON.parse(cached);
      }
    } catch (e) {
      this.logger.warn("Redis get failed, proceeding without cache");
    }

    const users: any = await this.manager.query("CALL sp_get_user(?);", [id]);
    const user = users?.[0]?.[0];

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const payload: any = {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
    };

    if (includeAddress) {
      const addrRes: any = await this.manager.query(
        "CALL sp_get_address_by_user(?);",
        [id]
      );
      const addr = addrRes?.[0]?.[0];
      if (addr) {
        payload.address = {
          street: addr.street,
          city: addr.city,
          postal_code: addr.postal_code,
        };
      }
    }

    if (includeRoles) {
      const rolesRes: any = await this.manager.query(
        "CALL sp_get_roles_by_user(?);",
        [id]
      );
      const roles = rolesRes?.[0]?.map((r: any) => r.name) || [];
      payload.roles = roles;
    }

    try {
      await this.redis.set(key, JSON.stringify(payload), "EX", 60);
      this.logger.debug(`Cached result for key: ${key}`);
    } catch (e) {
      this.logger.warn("Redis set failed, response still returned");
    }

    return payload;
  }

  /**
   * Get paginated list of users
   */
  async findAll(page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    const res: any = await this.manager.query("CALL sp_list_users(?, ?);", [
      offset,
      limit,
    ]);
    const rows = res?.[0] || [];

    return {
      data: rows,
      meta: {
        page,
        limit,
        total: rows.length,
      },
    };
  }

  /**
   * Update user by ID
   */
  async update(id: string, dto: UpdateUserDto) {
    const users: any = await this.manager.query("CALL sp_get_user(?);", [id]);
    const user = users?.[0]?.[0];

    if (!user) {
      throw new NotFoundException("User not found");
    }

    try {
      await this.manager.query("CALL sp_update_user(?, ?, ?, ?);", [
        id,
        dto.full_name || user.full_name,
        dto.email || user.email,
        dto.phone !== undefined ? dto.phone : user.phone,
      ]);

      await this.invalidateCache(id);
      this.logger.log(`User updated: ${id}`);

      return { message: "User updated successfully" };
    } catch (e: any) {
      if (e.code === "ER_DUP_ENTRY") {
        throw new ConflictException("Email already exists");
      }
      this.logger.error(`Error updating user: ${e.message}`, e.stack);
      throw new InternalServerErrorException("Failed to update user");
    }
  }

  /**
   * Soft delete user by ID
   */
  async remove(id: string) {
    const users: any = await this.manager.query("CALL sp_get_user(?);", [id]);
    const user = users?.[0]?.[0];

    if (!user) {
      throw new NotFoundException("User not found");
    }

    await this.manager.query("CALL sp_soft_delete_user(?);", [id]);
    await this.invalidateCache(id);
    this.logger.log(`User soft deleted: ${id}`);

    return { message: "User deleted successfully" };
  }

  /**
   * Invalidate all cache variants for a user
   */
  private async invalidateCache(id: string): Promise<void> {
    try {
      const pattern = `USER_DETAIL:${id}:A*:R*`;
      const keys = await this.redis.keys(pattern);

      if (keys.length > 0) {
        await this.redis.del(...keys);
        this.logger.debug(
          `Invalidated ${keys.length} cache keys for user ${id}`
        );
      }
    } catch (e) {
      this.logger.warn("Redis invalidation failed");
    }
  }
}
