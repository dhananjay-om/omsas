import {
  IsBoolean,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

// ---------------------------------------------------------------------------
// Theme DTOs (public output)
// ---------------------------------------------------------------------------

export interface ThemeDto {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  thumbnail_url: string | null;
  preview_url: string | null;
  version: string;
  config_schema: Record<string, unknown>;
  is_default: boolean;
  created_at: string;
}

export interface StoreThemeDto {
  id: string;
  store_id: string;
  theme_id: string;
  is_active: boolean;
  customizations: Record<string, unknown>;
  published_customizations: Record<string, unknown>;
  installed_at: string;
  published_at: string | null;
  theme: ThemeDto;
}

// ---------------------------------------------------------------------------
// Input DTOs (requests)
// ---------------------------------------------------------------------------

export class CreateThemeDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  slug!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(160)
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  thumbnail_url?: string;

  @IsOptional()
  @IsString()
  preview_url?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  version?: string;

  @IsOptional()
  @IsObject()
  config_schema?: Record<string, unknown>;

  @IsOptional()
  @IsBoolean()
  is_default?: boolean;
}

export class UpdateThemeDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  slug?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  thumbnail_url?: string;

  @IsOptional()
  @IsString()
  preview_url?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  version?: string;

  @IsOptional()
  @IsObject()
  config_schema?: Record<string, unknown>;

  @IsOptional()
  @IsBoolean()
  is_default?: boolean;
}

export class SaveCustomizationsDto {
  @IsObject()
  customizations!: Record<string, unknown>;
}
