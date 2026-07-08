import {
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { MenuLinkType } from '@prisma/client';

export class CreateMenuDto {
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  title!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(160)
  @Matches(/^[a-z0-9-]+$/, {
    message: 'handle must contain only lowercase letters, numbers, and hyphens',
  })
  handle!: string;
}

export class UpdateMenuDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  title?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  @Matches(/^[a-z0-9-]+$/, {
    message: 'handle must contain only lowercase letters, numbers, and hyphens',
  })
  handle?: string;
}

export class CreateMenuItemDto {
  @IsOptional()
  @IsUUID()
  parent_id?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(160)
  title!: string;

  @IsOptional()
  @IsEnum(MenuLinkType)
  link_type?: MenuLinkType;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  link_value?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  position?: number;
}

export class UpdateMenuItemDto {
  @IsOptional()
  @IsUUID()
  parent_id?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  title?: string;

  @IsOptional()
  @IsEnum(MenuLinkType)
  link_type?: MenuLinkType;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  link_value?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  position?: number;
}

class ReorderItemEntry {
  @IsUUID()
  id!: string;

  @IsInt()
  @Min(0)
  position!: number;
}

export class ReorderItemsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReorderItemEntry)
  items!: Array<{ id: string; position: number }>;
}
