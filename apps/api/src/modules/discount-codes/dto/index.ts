import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { PartialType } from '@nestjs/swagger';
import { DiscountType } from '@prisma/client';

export class CreateDiscountCodeDto {
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  @Matches(/^[A-Z0-9_-]+$/, {
    message: 'code must contain only uppercase letters, numbers, underscores, and hyphens',
  })
  code!: string;

  @IsEnum(DiscountType)
  type!: DiscountType;

  @IsNumber()
  @Min(0)
  value!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  min_order_amount?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  usage_limit?: number;

  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  applies_to_ids?: string[];

  @IsDateString()
  starts_at!: string;

  @IsOptional()
  @IsDateString()
  ends_at?: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

export class UpdateDiscountCodeDto extends PartialType(CreateDiscountCodeDto) {}

export class ValidateDiscountDto {
  @IsString()
  @MinLength(1)
  code!: string;

  @IsNumber()
  @Min(0)
  order_total!: number;
}
