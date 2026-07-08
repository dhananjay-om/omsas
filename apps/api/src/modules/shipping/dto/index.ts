import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

// ---- Shipping Zones ----

export class CreateShippingZoneDto {
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  name!: string;

  @IsArray()
  @IsString({ each: true })
  @Length(2, 2, { each: true })
  countries!: string[];

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

export class UpdateShippingZoneDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  name?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  countries?: string[];

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

// ---- Shipping Rates ----

export class CreateShippingRateDto {
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  carrier?: string;

  @IsNumber()
  @Min(0)
  price!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  min_weight?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  max_weight?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  min_order_amount?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  estimated_days?: number;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

export class UpdateShippingRateDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  carrier?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  price?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  min_weight?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  max_weight?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  min_order_amount?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  estimated_days?: number;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

// ---- Rate Calculation ----

export class CalculateShippingDto {
  @IsString()
  @Length(2, 2)
  country!: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  weight?: number;

  @IsNumber()
  @Min(0)
  order_amount!: number;
}
