import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

// ---------------------------------------------------------------------------
// Install / Activate
// ---------------------------------------------------------------------------

export class InstallThemeDto {
  @IsUUID()
  theme_id!: string;
}

// ---------------------------------------------------------------------------
// Sections
// ---------------------------------------------------------------------------

export class UpdateSectionsDto {
  @IsArray()
  sections!: unknown[];
}

// ---------------------------------------------------------------------------
// Custom CSS
// ---------------------------------------------------------------------------

export class UpdateCustomCssDto {
  @IsOptional()
  @IsString()
  css?: string;
}

// ---------------------------------------------------------------------------
// Banners
// ---------------------------------------------------------------------------

export class CreateBannerDto {
  @IsString()
  image_url!: string;

  @IsOptional()
  @IsString()
  mobile_image_url?: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  subtitle?: string;

  @IsOptional()
  @IsString()
  cta_text?: string;

  @IsOptional()
  @IsString()
  cta_url?: string;

  @IsOptional()
  @IsString()
  @IsIn(['left', 'center', 'right'])
  text_position?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  @Type(() => Number)
  overlay_opacity?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  position?: number;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

export class UpdateBannerDto {
  @IsOptional()
  @IsString()
  image_url?: string;

  @IsOptional()
  @IsString()
  mobile_image_url?: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  subtitle?: string;

  @IsOptional()
  @IsString()
  cta_text?: string;

  @IsOptional()
  @IsString()
  cta_url?: string;

  @IsOptional()
  @IsString()
  @IsIn(['left', 'center', 'right'])
  text_position?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  @Type(() => Number)
  overlay_opacity?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  position?: number;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

export class ReorderBannersDto {
  @IsArray()
  @IsUUID(undefined, { each: true })
  ids!: string[];
}
