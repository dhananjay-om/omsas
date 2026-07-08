import { Field, ID, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('GqlOrder')
export class OrderType {
  @Field(() => ID)
  id!: string;

  /** Sequential store order number. */
  @Field(() => Int)
  order_number!: number;

  @Field(() => String)
  status!: string;

  @Field(() => String)
  total_amount!: string;

  @Field(() => String)
  created_at!: string;
}
