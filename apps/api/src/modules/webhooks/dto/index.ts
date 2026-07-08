import {
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// ---- Supported event types ----

export const SUPPORTED_WEBHOOK_EVENTS = [
  'order.created',
  'order.paid',
  'order.fulfilled',
  'order.cancelled',
  'product.created',
  'product.updated',
  'customer.created',
] as const;

export type WebhookEvent = (typeof SUPPORTED_WEBHOOK_EVENTS)[number];

// ---- Create ----

export class CreateWebhookEndpointDto {
  @ApiProperty({
    example: 'https://example.com/hooks/orders',
    description: 'URL that will receive webhook POST requests',
  })
  @IsUrl({ require_tld: false })
  @MaxLength(2048)
  url!: string;

  @ApiProperty({
    type: [String],
    example: ['order.created', 'order.paid'],
    enum: SUPPORTED_WEBHOOK_EVENTS,
    description: 'List of event types this endpoint subscribes to',
  })
  @IsArray()
  @IsString({ each: true })
  @IsIn([...SUPPORTED_WEBHOOK_EVENTS], { each: true })
  events!: string[];

  @ApiPropertyOptional({
    description:
      'HMAC-SHA256 signing secret. Auto-generated (32-char hex) if omitted.',
    maxLength: 160,
  })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  secret?: string;
}

// ---- Update ----

export class UpdateWebhookEndpointDto {
  @ApiPropertyOptional({ example: 'https://example.com/hooks/v2' })
  @IsOptional()
  @IsUrl({ require_tld: false })
  @MaxLength(2048)
  url?: string;

  @ApiPropertyOptional({
    type: [String],
    enum: SUPPORTED_WEBHOOK_EVENTS,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @IsIn([...SUPPORTED_WEBHOOK_EVENTS], { each: true })
  events?: string[];

  @ApiPropertyOptional({ description: 'Enable or disable this endpoint' })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
