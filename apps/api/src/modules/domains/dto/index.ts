import { IsBoolean, IsFQDN, IsOptional, IsString } from 'class-validator';

export class CreateDomainDto {
  @IsString()
  @IsFQDN()
  domain!: string;

  @IsOptional()
  @IsBoolean()
  is_primary?: boolean;
}
