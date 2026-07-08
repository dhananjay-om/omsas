import {
  IsBoolean,
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CustomerRegisterDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  first_name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  last_name?: string;

  @IsOptional()
  @IsBoolean()
  accepts_marketing?: boolean;
}

export class CustomerLoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  password!: string;
}

export class UpdateCustomerProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(160)
  first_name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  last_name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;

  @IsOptional()
  @IsBoolean()
  accepts_marketing?: boolean;
}

export class ChangeCustomerPasswordDto {
  @IsString()
  current_password!: string;

  @IsString()
  @MinLength(8)
  new_password!: string;
}

export class CustomerForgotPasswordDto {
  @IsEmail()
  email!: string;
}

export class CustomerResetPasswordDto {
  @IsString()
  token!: string;

  @IsString()
  @MinLength(8)
  new_password!: string;
}

export class CustomerAddressInputDto {
  @IsString()
  @MinLength(1)
  @MaxLength(320)
  address1!: string;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  address2?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(160)
  city!: string;

  @IsString()
  @Length(2, 2)
  country_code!: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  first_name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  last_name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  company?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  province?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  zip?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;

  @IsOptional()
  @IsBoolean()
  is_default?: boolean;
}

export class UpdateCustomerAddressInputDto extends PartialType(CustomerAddressInputDto) {}

export class CustomerOrdersQueryDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  limit?: number;
}
