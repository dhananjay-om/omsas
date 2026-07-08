import {
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateTaxConfigDto {
  @IsOptional()
  @IsString()
  @Matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, {
    message: 'Invalid GSTIN format',
  })
  gstin?: string;

  @IsOptional()
  @IsString()
  legal_name?: string;

  @IsString()
  origin_state_code!: string;

  @IsOptional()
  @IsBoolean()
  is_composition?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(10)
  @Type(() => Number)
  composition_rate?: number;

  @IsOptional()
  @IsBoolean()
  prices_include_tax?: boolean;

  @IsOptional()
  @IsBoolean()
  show_tax_on_storefront?: boolean;
}

export class CreateTaxRateDto {
  @IsString()
  name!: string;

  @IsString()
  @Matches(/^[0-9]{4,8}$/, { message: 'HSN code must be 4–8 digits' })
  hsn_code!: string;

  @IsNumber()
  @IsIn([0, 5, 12, 18, 28])
  @Type(() => Number)
  rate!: number;

  @IsOptional()
  @IsBoolean()
  is_default?: boolean;
}

export class UpdateTaxRateDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[0-9]{4,8}$/)
  hsn_code?: string;

  @IsOptional()
  @IsNumber()
  @IsIn([0, 5, 12, 18, 28])
  @Type(() => Number)
  rate?: number;

  @IsOptional()
  @IsBoolean()
  is_default?: boolean;
}

export class PreviewTaxDto {
  @IsString()
  customer_state_code!: string;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  amount!: number;

  @IsOptional()
  @IsString()
  tax_rate_id?: string;
}
