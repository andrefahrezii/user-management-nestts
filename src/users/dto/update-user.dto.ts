import {
  IsEmail,
  IsOptional,
  IsString,
  Length,
  Matches,
} from "class-validator";
import { ApiPropertyOptional } from "@nestjs/swagger";

export class UpdateUserDto {
  @ApiPropertyOptional({
    description: "User full name",
    example: "Jane Doe",
    maxLength: 150,
    minLength: 1,
  })
  @IsOptional()
  @IsString()
  @Length(1, 150, { message: "Full name must be between 1 and 150 characters" })
  full_name?: string;

  @ApiPropertyOptional({
    description: "User email address",
    example: "jane@example.com",
    format: "email",
  })
  @IsOptional()
  @IsEmail({}, { message: "Invalid email format" })
  email?: string;

  @ApiPropertyOptional({
    description: "User phone number (Indonesian format)",
    example: "081234567890",
    pattern: "^(\\+62|62|0)[0-9]{9,13}$",
  })
  @IsOptional()
  @IsString()
  @Matches(/^(\+62|62|0)[0-9]{9,13}$/, {
    message:
      "Phone number must be in valid Indonesian format (e.g., 081234567890 or +6281234567890)",
  })
  phone?: string;
}
