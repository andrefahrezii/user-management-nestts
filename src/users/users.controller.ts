import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Query,
  Put,
  Delete,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
  ParseIntPipe,
  DefaultValuePipe,
} from "@nestjs/common";
import { UsersService } from "./users.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import {
  ApiTags,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiNotFoundResponse,
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiOperation,
  ApiQuery,
  ApiParam,
  ApiInternalServerErrorResponse,
} from "@nestjs/swagger";
import {
  UserBaseDto,
  UserListDto,
  CreateUserResponseDto,
  MessageResponseDto,
} from "./dto/user-response.dto";

@ApiTags("users")
@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @ApiOperation({
    summary: "Create a new user",
    description:
      "Creates a new user with the provided information. Email must be unique.",
  })
  @ApiCreatedResponse({
    description: "User created successfully",
    type: CreateUserResponseDto,
  })
  @ApiBadRequestResponse({
    description: "Validation error - Invalid input data",
    schema: {
      example: {
        statusCode: 400,
        message: [
          "email must be an email",
          "full_name must be between 1 and 150 characters",
        ],
        error: "Bad Request",
      },
    },
  })
  @ApiConflictResponse({
    description: "Email already exists",
    schema: {
      example: {
        statusCode: 409,
        message: "Email already exists",
        error: "Conflict",
      },
    },
  })
  @ApiInternalServerErrorResponse({
    description: "Internal server error",
    schema: {
      example: {
        statusCode: 500,
        message: "Failed to create user",
        error: "Internal Server Error",
      },
    },
  })
  create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  @Get(":id")
  @ApiOperation({
    summary: "Get user by ID with optional relations",
    description:
      "Retrieves a user by ID. Can optionally include address and roles data. Response is cached for 60 seconds.",
  })
  @ApiParam({
    name: "id",
    description: "User UUID",
    example: "123e4567-e89b-12d3-a456-426614174000",
    type: "string",
    format: "uuid",
  })
  @ApiQuery({
    name: "includeAddress",
    required: false,
    type: Boolean,
    description: "Include user address in response",
    example: true,
  })
  @ApiQuery({
    name: "includeRoles",
    required: false,
    type: Boolean,
    description: "Include user roles in response",
    example: true,
  })
  @ApiOkResponse({
    description: "User found",
    schema: {
      oneOf: [
        {
          title: "Basic user info",
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            full_name: { type: "string" },
            email: { type: "string", format: "email" },
          },
        },
        {
          title: "User with address",
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            full_name: { type: "string" },
            email: { type: "string", format: "email" },
            address: {
              type: "object",
              properties: {
                street: { type: "string" },
                city: { type: "string" },
                postal_code: { type: "string" },
              },
            },
          },
        },
        {
          title: "User with roles",
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            full_name: { type: "string" },
            email: { type: "string", format: "email" },
            roles: { type: "array", items: { type: "string" } },
          },
        },
        {
          title: "User with full details",
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            full_name: { type: "string" },
            email: { type: "string", format: "email" },
            address: {
              type: "object",
              properties: {
                street: { type: "string" },
                city: { type: "string" },
                postal_code: { type: "string" },
              },
            },
            roles: { type: "array", items: { type: "string" } },
          },
        },
      ],
    },
  })
  @ApiNotFoundResponse({
    description: "User not found",
    schema: {
      example: {
        statusCode: 404,
        message: "User not found",
        error: "Not Found",
      },
    },
  })
  @ApiBadRequestResponse({
    description: "Invalid UUID format",
    schema: {
      example: {
        statusCode: 400,
        message: "Validation failed (uuid is expected)",
        error: "Bad Request",
      },
    },
  })
  findOne(
    @Param("id", ParseUUIDPipe) id: string,
    @Query("includeAddress") includeAddress?: string,
    @Query("includeRoles") includeRoles?: string
  ) {
    const addr = includeAddress === "true";
    const roles = includeRoles === "true";
    return this.usersService.findOne(id, addr, roles);
  }

  @Get()
  @ApiOperation({
    summary: "Get list of users with pagination",
    description: "Retrieves a paginated list of all active users (non-deleted)",
  })
  @ApiQuery({
    name: "page",
    required: false,
    type: Number,
    description: "Page number (starts from 1)",
    example: 1,
  })
  @ApiQuery({
    name: "limit",
    required: false,
    type: Number,
    description: "Number of items per page",
    example: 10,
  })
  @ApiOkResponse({
    description: "List of users with pagination metadata",
    type: UserListDto,
    schema: {
      example: {
        data: [
          {
            id: "123e4567-e89b-12d3-a456-426614174000",
            full_name: "John Doe",
            email: "john@example.com",
          },
        ],
        meta: {
          page: 1,
          limit: 10,
          total: 1,
        },
      },
    },
  })
  findAll(
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("limit", new DefaultValuePipe(10), ParseIntPipe) limit: number
  ) {
    return this.usersService.findAll(page, limit);
  }

  @Put(":id")
  @ApiOperation({
    summary: "Update user by ID",
    description:
      "Updates user information. Only provided fields will be updated. Invalidates all related cache entries.",
  })
  @ApiParam({
    name: "id",
    description: "User UUID",
    example: "123e4567-e89b-12d3-a456-426614174000",
    type: "string",
    format: "uuid",
  })
  @ApiOkResponse({
    description: "User updated successfully",
    type: MessageResponseDto,
    schema: {
      example: {
        message: "User updated successfully",
      },
    },
  })
  @ApiNotFoundResponse({
    description: "User not found",
    schema: {
      example: {
        statusCode: 404,
        message: "User not found",
        error: "Not Found",
      },
    },
  })
  @ApiConflictResponse({
    description: "Email already exists",
    schema: {
      example: {
        statusCode: 409,
        message: "Email already exists",
        error: "Conflict",
      },
    },
  })
  @ApiBadRequestResponse({
    description: "Invalid input data or UUID format",
    schema: {
      example: {
        statusCode: 400,
        message: "Validation failed",
        error: "Bad Request",
      },
    },
  })
  update(@Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Soft delete user by ID",
    description:
      "Performs a soft delete on the user (sets deleted_at timestamp). Invalidates all related cache entries.",
  })
  @ApiParam({
    name: "id",
    description: "User UUID",
    example: "123e4567-e89b-12d3-a456-426614174000",
    type: "string",
    format: "uuid",
  })
  @ApiOkResponse({
    description: "User deleted successfully",
    type: MessageResponseDto,
    schema: {
      example: {
        message: "User deleted successfully",
      },
    },
  })
  @ApiNotFoundResponse({
    description: "User not found",
    schema: {
      example: {
        statusCode: 404,
        message: "User not found",
        error: "Not Found",
      },
    },
  })
  @ApiBadRequestResponse({
    description: "Invalid UUID format",
    schema: {
      example: {
        statusCode: 400,
        message: "Validation failed (uuid is expected)",
        error: "Bad Request",
      },
    },
  })
  remove(@Param("id", ParseUUIDPipe) id: string) {
    return this.usersService.remove(id);
  }
}
