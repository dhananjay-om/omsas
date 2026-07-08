import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PartialType } from '@nestjs/swagger';
import { ProductMediaType, ProductStatus, WeightUnit } from '@prisma/client';

export class CreateProductDto {
  @IsString()
  @MinLength(1)
  @MaxLength(320)
  title!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(320)
  @Matches(/^[a-z0-9-]+$/, {
    message: 'handle must contain only lowercase letters, numbers, and hyphens',
  })
  handle!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  vendor?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  product_type?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsUUID()
  category_id?: string;

  @IsOptional()
  @IsUUID()
  brand_id?: string;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  seo_title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  seo_description?: string;

  @IsOptional()
  @IsUUID()
  tax_rate_id?: string | null;

  @IsOptional()
  @IsBoolean()
  is_tax_exempt?: boolean;
}

export class UpdateProductDto extends PartialType(CreateProductDto) {}

export class CreateVariantDto {
  @IsOptional()
  @IsString()
  @MaxLength(160)
  sku?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  barcode?: string;

  @IsNumber()
  @Min(0)
  price!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  compare_at_price?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  cost?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  weight?: number;

  @IsOptional()
  @IsEnum(WeightUnit)
  weight_unit?: WeightUnit;

  @IsOptional()
  @IsInt()
  inventory_quantity?: number;

  @IsOptional()
  @IsBoolean()
  track_inventory?: boolean;

  @IsOptional()
  @IsBoolean()
  continue_selling_when_out?: boolean;

  @IsOptional()
  @IsUUID()
  option1_value_id?: string;

  @IsOptional()
  @IsUUID()
  option2_value_id?: string;

  @IsOptional()
  @IsUUID()
  option3_value_id?: string;

  @IsOptional()
  @IsString()
  image_url?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  position?: number;
}

export class UpdateVariantDto extends PartialType(CreateVariantDto) {}

export class CreateOptionDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  position?: number;
}

export class CreateOptionValueDto {
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  value!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  position?: number;
}

export class AddMediaDto {
  @IsUrl()
  url!: string;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  alt?: string;

  @IsOptional()
  @IsEnum(ProductMediaType)
  type?: ProductMediaType;

  @IsOptional()
  @IsInt()
  @Min(0)
  position?: number;
}

export class SetThumbnailDto {
  @IsUUID()
  mediaId!: string;
}

export class ListProductsQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;

  @IsOptional()
  @IsUUID()
  category_id?: string;

  @IsOptional()
  @IsUUID()
  brand_id?: string;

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
