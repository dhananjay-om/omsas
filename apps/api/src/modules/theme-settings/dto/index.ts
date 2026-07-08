import { IsObject, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateThemeSettingsDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  theme_id?: string;

  @IsOptional()
  @IsObject()
  settings?: Record<string, unknown>;
}
