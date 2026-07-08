import {
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export const CAMPAIGN_STATUSES = ['draft', 'scheduled', 'sending', 'sent', 'cancelled'] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export class CreateCampaignDto {
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  name!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(320)
  subject!: string;

  @IsString()
  @MinLength(1)
  body_html!: string;

  @IsOptional()
  @IsObject()
  recipient_filter?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  scheduled_at?: string;
}

export class UpdateCampaignDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(320)
  subject?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  body_html?: string;

  @IsOptional()
  @IsObject()
  recipient_filter?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  scheduled_at?: string;
}

export class ListCampaignsQueryDto {
  @IsOptional()
  @IsIn(CAMPAIGN_STATUSES)
  status?: CampaignStatus;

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
