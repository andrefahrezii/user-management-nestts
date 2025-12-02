import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class AddressDto {
  @ApiProperty({ example: "Jl. Sudirman No. 1" })
  street: string;

  @ApiProperty({ example: "Jakarta" })
  city: string;

  @ApiProperty({ example: "10110" })
  postal_code: string;
}

export class UserBaseDto {
  @ApiProperty({
    description: "User unique identifier (UUID)",
    example: "123e4567-e89b-12d3-a456-426614174000",
    format: "uuid",
  })
  id: string;

  @ApiProperty({
    description: "User full name",
    example: "John Doe",
  })
  full_name: string;

  @ApiProperty({
    description: "User email address",
    example: "john@example.com",
    format: "email",
  })
  email: string;

  @ApiPropertyOptional({
    description: "User phone number",
    example: "081234567890",
  })
  phone?: string;
}

export class UserWithAddressDto extends UserBaseDto {
  @ApiProperty({
    type: AddressDto,
    description: "User address information",
  })
  address: AddressDto;
}

export class UserWithRolesDto extends UserBaseDto {
  @ApiProperty({
    type: [String],
    description: "User roles",
    example: ["admin", "editor"],
  })
  roles: string[];
}

export class UserFullDto extends UserBaseDto {
  @ApiProperty({
    type: AddressDto,
    description: "User address information",
  })
  address: AddressDto;

  @ApiProperty({
    type: [String],
    description: "User roles",
    example: ["admin", "editor"],
  })
  roles: string[];
}

export class PaginationMetaDto {
  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 10 })
  limit: number;

  @ApiProperty({ example: 100 })
  total: number;
}

export class UserListDto {
  @ApiProperty({ type: [UserBaseDto] })
  data: UserBaseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta: PaginationMetaDto;
}

export class MessageResponseDto {
  @ApiProperty({ example: "Operation successful" })
  message: string;
}

export class CreateUserResponseDto extends MessageResponseDto {
  @ApiProperty({
    description: "Created user ID",
    example: "123e4567-e89b-12d3-a456-426614174000",
    format: "uuid",
  })
  id: string;
}
