import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PartialType } from '@nestjs/swagger';
import { ContentStatus } from '@prisma/client';

export class CreatePageDto {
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
  body_html?: string;

  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  seo_title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  seo_description?: string;
}

export class UpdatePageDto extends PartialType(CreatePageDto) {
  @IsOptional()
  @IsBoolean()
  published?: boolean;
}

export class CreateBlogPostDto {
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
  body_html?: string;

  @IsOptional()
  @IsString()
  excerpt?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(160)
  author!: string;

  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsString()
  cover_image_url?: string;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  seo_title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  seo_description?: string;
}

export class UpdateBlogPostDto extends PartialType(CreateBlogPostDto) {
  @IsOptional()
  @IsBoolean()
  published?: boolean;
}

export class ListBlogPostsQueryDto {
  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;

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
