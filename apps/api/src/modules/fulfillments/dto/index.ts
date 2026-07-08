import {
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { FulfillmentStatus } from '@prisma/client';

export class FulfillmentItemDto {
  @IsUUID()
  line_item_id!: string;

  @IsInt()
  @Min(1)
  quantity!: number;
}

export class CreateFulfillmentDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FulfillmentItemDto)
  items!: FulfillmentItemDto[];

  @IsOptional()
  @IsUUID()
  location_id?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  tracking_company?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  tracking_number?: string;

  @IsOptional()
  @IsString()
  tracking_url?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateFulfillmentDto {
  @IsOptional()
  @IsEnum(FulfillmentStatus)
  status?: FulfillmentStatus;

  @IsOptional()
  @IsString()
  tracking_company?: string;

  @IsOptional()
  @IsString()
  tracking_number?: string;

  @IsOptional()
  @IsString()
  tracking_url?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class MarkShippedDto {
  @IsOptional()
  @IsString()
  @MaxLength(160)
  tracking_company?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  tracking_number?: string;

  @IsOptional()
  @IsString()
  tracking_url?: string;

  @IsOptional()
  @IsDateString()
  estimated_delivery_date?: string;
}
