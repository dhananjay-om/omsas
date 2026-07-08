import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
} from 'class-validator';
import { PaymentGateway } from '@prisma/client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePaymentIntentDto {
  @ApiProperty({ description: 'Store the payment belongs to', format: 'uuid' })
  @IsUUID()
  store_id!: string;

  @ApiPropertyOptional({ description: 'Associated order (optional)', format: 'uuid' })
  @IsOptional()
  @IsUUID()
  order_id?: string;

  @ApiProperty({ description: 'Amount in main currency unit (e.g. 10.99 for $10.99)', minimum: 0.01 })
  @IsNumber()
  @Min(0.01)
  amount!: number;

  @ApiProperty({ description: 'ISO 4217 currency code (e.g. USD)', minLength: 3, maxLength: 3 })
  @IsString()
  @Length(3, 3)
  currency!: string;

  @ApiProperty({ enum: PaymentGateway, description: 'Payment gateway to use' })
  @IsEnum(PaymentGateway)
  gateway!: PaymentGateway;

  @ApiPropertyOptional({ description: 'Client-supplied idempotency key' })
  @IsOptional()
  @IsString()
  idempotency_key?: string;
}

export class CapturePaymentDto {
  @ApiPropertyOptional({
    description: 'Partial amount in main currency unit. Omit to capture/refund the full amount.',
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  partial_amount?: number;
}
