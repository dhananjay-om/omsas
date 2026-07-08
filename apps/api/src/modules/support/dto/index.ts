import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';

// ---- Enums ----

export enum SupportTicketPriority {
  low = 'low',
  medium = 'medium',
  high = 'high',
  critical = 'critical',
}

export enum SupportTicketStatus {
  open = 'open',
  in_progress = 'in_progress',
  resolved = 'resolved',
  closed = 'closed',
}

// ---- Tenant DTOs ----

export class CreateTicketDto {
  @IsString()
  @MinLength(1)
  @MaxLength(320)
  subject!: string;

  @IsString()
  @MinLength(1)
  body!: string;

  @IsOptional()
  @IsEnum(SupportTicketPriority)
  priority?: SupportTicketPriority;
}

/** Tenant users may only update subject and body — not status. */
export class UpdateTicketDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(320)
  subject?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  body?: string;
}

export class ListTicketsQueryDto {
  @IsOptional()
  @IsEnum(SupportTicketStatus)
  status?: SupportTicketStatus;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  limit?: number;
}

// ---- Admin DTOs ----

/** Super-admin can filter across all tenants by status or a specific tenant_id. */
export class AdminListTicketsQueryDto {
  @IsOptional()
  @IsEnum(SupportTicketStatus)
  status?: SupportTicketStatus;

  @IsOptional()
  @IsUUID()
  tenant_id?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  limit?: number;
}

/** Super-admin can update the status of any ticket. */
export class AdminUpdateTicketDto {
  @IsEnum(SupportTicketStatus)
  status!: SupportTicketStatus;
}

// ---- Impersonation ----

export class ImpersonateDto {
  @IsUUID()
  tenant_id!: string;

  @IsUUID()
  user_id!: string;
}
