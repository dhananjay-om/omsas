import { z } from 'zod';

import { EmailSchema, PasswordSchema, UuidSchema } from '../common/index.js';

export const SignupRequestSchema = z.object({
  email: EmailSchema,
  password: PasswordSchema,
  full_name: z.string().min(1).max(120),
  organization_name: z.string().min(1).max(120),
  captcha_token: z.string().optional(),
});
export type SignupRequest = z.infer<typeof SignupRequestSchema>;

export const LoginRequestSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1),
  mfa_code: z.string().regex(/^\d{6}$/).optional(),
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const ForgotPasswordRequestSchema = z.object({
  email: EmailSchema,
});
export type ForgotPasswordRequest = z.infer<typeof ForgotPasswordRequestSchema>;

export const ResetPasswordRequestSchema = z.object({
  token: z.string().min(1),
  password: PasswordSchema,
});
export type ResetPasswordRequest = z.infer<typeof ResetPasswordRequestSchema>;

export const VerifyEmailRequestSchema = z.object({
  token: z.string().min(1),
});
export type VerifyEmailRequest = z.infer<typeof VerifyEmailRequestSchema>;

export const RefreshTokenRequestSchema = z.object({
  refresh_token: z.string().min(1),
});
export type RefreshTokenRequest = z.infer<typeof RefreshTokenRequestSchema>;

export const MfaEnrollResponseSchema = z.object({
  secret: z.string(),
  otpauth_url: z.string(),
  recovery_codes: z.array(z.string()),
});
export type MfaEnrollResponse = z.infer<typeof MfaEnrollResponseSchema>;

export const MfaVerifyRequestSchema = z.object({
  code: z.string().regex(/^\d{6}$/),
});
export type MfaVerifyRequest = z.infer<typeof MfaVerifyRequestSchema>;

export const AuthTokensSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  token_type: z.literal('Bearer'),
  expires_in: z.number().int().positive(),
});
export type AuthTokens = z.infer<typeof AuthTokensSchema>;

export const AuthSessionUserSchema = z.object({
  id: UuidSchema,
  email: EmailSchema,
  full_name: z.string(),
  email_verified_at: z.string().nullable(),
  mfa_enabled: z.boolean(),
});
export type AuthSessionUser = z.infer<typeof AuthSessionUserSchema>;

export const LoginResponseSchema = z.union([
  z.object({
    status: z.literal('authenticated'),
    user: AuthSessionUserSchema,
    tokens: AuthTokensSchema,
  }),
  z.object({
    status: z.literal('mfa_required'),
    mfa_challenge_token: z.string(),
  }),
]);
export type LoginResponse = z.infer<typeof LoginResponseSchema>;
