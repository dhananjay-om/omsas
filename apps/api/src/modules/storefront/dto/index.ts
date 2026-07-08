import {
  IsArray,
  IsEmail,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  Max,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ListStorefrontProductsQueryDto {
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

  /** Filter by collection handle (slug). */
  @IsOptional()
  @IsString()
  collection_handle?: string;
}

export class ListStorefrontBlogPostsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

// ---------------------------------------------------------------------------
// Checkout DTOs
// ---------------------------------------------------------------------------

export class CheckoutAddressDto {
  @IsString()
  line1!: string;

  @IsOptional()
  @IsString()
  line2?: string;

  @IsString()
  city!: string;

  @IsString()
  state!: string;

  @IsString()
  postal_code!: string;

  @IsString()
  country_code!: string;
}

export class CheckoutCustomerDto {
  @IsString()
  name!: string;

  @IsEmail()
  email!: string;

  @IsOptional()
  @IsString()
  phone?: string;
}

export class CheckoutLineItemDto {
  @IsUUID()
  variant_id!: string;

  @IsInt()
  @Min(1)
  quantity!: number;
}

export class CheckoutBodyDto {
  @ValidateNested()
  @Type(() => CheckoutCustomerDto)
  customer!: CheckoutCustomerDto;

  @ValidateNested()
  @Type(() => CheckoutAddressDto)
  shipping_address!: CheckoutAddressDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CheckoutLineItemDto)
  line_items!: CheckoutLineItemDto[];

  @IsOptional()
  @IsString()
  shipping_rate_id?: string;

  @IsIn(['cod', 'card'])
  payment_method!: 'cod' | 'card';

  @IsOptional()
  @IsString()
  discount_code?: string;

  /** 2-letter Indian state code for GST calculation (e.g. 'MH', 'KA') */
  @IsOptional()
  @IsString()
  customer_state_code?: string;

  /** Buyer's GSTIN for B2B orders */
  @IsOptional()
  @IsString()
  buyer_gstin?: string;
}

// ---------------------------------------------------------------------------
// Storefront discount DTOs
// ---------------------------------------------------------------------------

export class StorefrontDiscountLineItemDto {
  @IsString()
  variant_id!: string;

  @IsInt()
  @Min(1)
  quantity!: number;

  @IsNumber()
  @Min(0)
  price!: number;
}

export class StorefrontValidateDiscountDto {
  @IsString()
  code!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StorefrontDiscountLineItemDto)
  line_items!: StorefrontDiscountLineItemDto[];

  @IsOptional()
  @IsString()
  customer_id?: string;
}
