import {
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { PartialType } from '@nestjs/swagger';

export class CreatePlanDto {
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  name!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(160)
  @Matches(/^[a-z0-9-]+$/, {
    message: 'handle must contain only lowercase letters, numbers, and hyphens',
  })
  handle!: string;

  @IsNumber()
  @Min(0)
  price_monthly!: number;

  @IsNumber()
  @Min(0)
  price_yearly!: number;

  @IsOptional()
  @IsObject()
  features?: Record<string, unknown>;

  @IsOptional()
  @IsInt()
  @Min(0)
  max_products?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  max_stores?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  trial_days?: number;
}

export class UpdatePlanDto extends PartialType(CreatePlanDto) {}

export class SubscribeDto {
  @IsUUID()
  plan_id!: string;

  @IsIn(['monthly', 'yearly'])
  billing_interval!: string;
}

export class ChangePlanDto {
  @IsUUID()
  plan_id!: string;

  @IsIn(['monthly', 'yearly'])
  billing_interval!: string;
}
