import { Field, ID, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('ProductVariant')
export class ProductVariantType {
  @Field(() => ID)
  id!: string;

  @Field(() => String, { nullable: true })
  sku!: string | null;

  @Field(() => String)
  price!: string;

  @Field(() => Int)
  inventory_quantity!: number;
}

@ObjectType('Product')
export class ProductType {
  @Field(() => ID)
  id!: string;

  @Field(() => String)
  name!: string;

  @Field(() => String)
  handle!: string;

  @Field(() => String, { nullable: true })
  description!: string | null;

  @Field(() => String)
  status!: string;

  @Field(() => [ProductVariantType])
  variants!: ProductVariantType[];

  @Field(() => String)
  created_at!: string;
}
