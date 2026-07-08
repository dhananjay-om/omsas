import {
  IsEmail,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateCartDto {
  @IsOptional()
  @IsUUID()
  customer_id?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(160)
  session_id!: string;

  @IsOptional()
  @IsEmail()
  email?: string;
}

export class AddCartItemDto {
  @IsUUID()
  product_id!: string;

  @IsUUID()
  variant_id!: string;

  @IsInt()
  @Min(1)
  quantity!: number;

  @IsNumber()
  @Min(0)
  price!: number;

  @IsString()
  @MinLength(1)
  title!: string;

  @IsOptional()
  @IsString()
  variant_title?: string;

  @IsOptional()
  @IsString()
  image_url?: string;
}

export class UpdateCartItemDto {
  @IsInt()
  @Min(0)
  quantity!: number;
}

export class ApplyDiscountDto {
  @IsString()
  @MinLength(1)
  code!: string;
}
