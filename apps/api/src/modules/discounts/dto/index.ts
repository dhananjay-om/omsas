import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { PartialType } from '@nestjs/swagger';
import { DiscountApplication, DiscountScope, DiscountType } from '@prisma/client';

export class CreateDiscountDto {
  @IsString()
  @MaxLength(120)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  code?: string;

  @IsEnum(DiscountType)
  type!: DiscountType;

  @IsNumber()
  @Min(0.01)
  @Type(() => Number)
  value!: number;

  @IsEnum(DiscountApplication)
  application!: DiscountApplication;

  @IsOptional()
  @IsEnum(DiscountScope)
  scope?: DiscountScope;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  min_order_amount?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  usage_limit?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  per_customer_limit?: number;

  @IsOptional()
  @IsString()
  starts_at?: string;

  @IsOptional()
  @IsString()
  ends_at?: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

export class UpdateDiscountDto extends PartialType(CreateDiscountDto) {}

export class AddDiscountProductsDto {
  @IsArray()
  @IsUUID('4', { each: true })
  product_ids!: string[];
}

export class AddDiscountCollectionsDto {
  @IsArray()
  @IsUUID('4', { each: true })
  collection_ids!: string[];
}

export class DiscountLineItemDto {
  @IsString()
  variant_id!: string;

  @IsInt()
  @Min(1)
  quantity!: number;

  @IsNumber()
  @Min(0)
  price!: number;
}

export class ValidateDiscountBodyDto {
  @IsString()
  code!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DiscountLineItemDto)
  line_items!: DiscountLineItemDto[];

  @IsOptional()
  @IsString()
  customer_id?: string;
}

export class ListDiscountsQueryDto {
  @IsOptional()
  @IsEnum(DiscountApplication)
  application?: DiscountApplication;

  @IsOptional()
  @IsEnum(DiscountType)
  type?: DiscountType;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  @IsBoolean()
  is_active?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
