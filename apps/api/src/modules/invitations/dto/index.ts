import { IsEmail, IsEnum, IsString, MinLength } from 'class-validator';
import { TenantMembershipRole } from '@prisma/client';

export class CreateInvitationDto {
  @IsEmail() email!: string;
  @IsEnum(TenantMembershipRole) role!: TenantMembershipRole;
}

export class AcceptInvitationDto {
  @IsString() @MinLength(1) token!: string;
}
