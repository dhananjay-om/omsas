import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class SignupDto {
  @IsEmail() @MaxLength(254) email!: string;
  @IsString() @MinLength(10) @MaxLength(200) password!: string;
  @IsString() @MinLength(1) @MaxLength(120) full_name!: string;
  @IsString() @MinLength(1) @MaxLength(120) organization_name!: string;
  @IsOptional() @IsString() captcha_token?: string;
}

export class LoginDto {
  @IsEmail() email!: string;
  @IsString() @MinLength(1) password!: string;
  @IsOptional() @Matches(/^\d{6}$/) mfa_code?: string;
}

export class VerifyEmailDto {
  @IsString() @MinLength(1) token!: string;
}

export class ForgotPasswordDto {
  @IsEmail() email!: string;
}

export class ResetPasswordDto {
  @IsString() @MinLength(1) token!: string;
  @IsString() @MinLength(10) @MaxLength(200) password!: string;
}

export class RefreshDto {
  @IsString() @MinLength(1) refresh_token!: string;
}

export class MfaVerifyDto {
  @IsString() @Matches(/^\d{6}$/) code!: string;
}
