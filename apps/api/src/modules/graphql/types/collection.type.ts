import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType('GqlCollection')
export class CollectionType {
  @Field(() => ID)
  id!: string;

  @Field(() => String)
  name!: string;

  @Field(() => String)
  handle!: string;

  @Field(() => String, { nullable: true })
  description!: string | null;
}
