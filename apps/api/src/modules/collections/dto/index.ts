import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { CollectionType } from '@prisma/client';

export class CreateCollectionDto {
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
  @IsEnum(CollectionType)
  type?: CollectionType;

  @IsOptional()
  @IsString()
  image_url?: string;
}

export class UpdateCollectionDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(320)
  title?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(320)
  @Matches(/^[a-z0-9-]+$/, {
    message: 'handle must contain only lowercase letters, numbers, and hyphens',
  })
  handle?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(CollectionType)
  type?: CollectionType;

  @IsOptional()
  @IsString()
  image_url?: string;

  /**
   * true  → set published_at = now() (idempotent if already published)
   * false → clear published_at (un-publish)
   */
  @IsOptional()
  @IsBoolean()
  published?: boolean;
}

export class AddProductToCollectionDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  position?: number;
}
