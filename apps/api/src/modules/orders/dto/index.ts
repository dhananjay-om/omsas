import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { OrderStatus } from '@prisma/client';

export class CreateOrderLineItemDto {
  @IsOptional()
  @IsUUID()
  product_id?: string;

  @IsOptional()
  @IsUUID()
  variant_id?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(320)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  variant_title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  sku?: string;

  @IsInt()
  @Min(1)
  quantity!: number;

  @IsNumber()
  @Min(0)
  price!: number;

  @IsOptional()
  @IsBoolean()
  requires_shipping?: boolean;

  @IsOptional()
  @IsString()
  image_url?: string;
}

export class CreateOrderDto {
  @IsEmail()
  email!: string;

  @IsOptional()
  @IsUUID()
  customer_id?: string;

  @IsOptional()
  @IsUUID()
  cart_id?: string;

  @IsString()
  @Length(3, 3)
  currency!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOrderLineItemDto)
  line_items!: CreateOrderLineItemDto[];

  @IsOptional()
  @IsNumber()
  @Min(0)
  discount_amount?: number;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  discount_code?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  shipping_amount?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  tax_amount?: number;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  shipping_name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  shipping_address1?: string;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  shipping_address2?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  shipping_city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  shipping_province?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2)
  shipping_country_code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  shipping_zip?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  shipping_phone?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}

export class UpdateOrderDto {
  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(320)
  shipping_name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  shipping_address1?: string;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  shipping_address2?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  shipping_city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  shipping_province?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2)
  shipping_country_code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  shipping_zip?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  shipping_phone?: string;
}

export class TransitionOrderDto {
  @IsOptional()
  @IsString()
  @MaxLength(320)
  reason?: string;
}

export class AddOrderNoteDto {
  @IsString()
  @MinLength(1)
  body!: string;
}

export class ListOrdersQueryDto {
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsUUID()
  customer_id?: string;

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
