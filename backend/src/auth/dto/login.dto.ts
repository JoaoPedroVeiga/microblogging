// login.dto.ts - CORRIGIDO
import { IsEmail, IsString, MinLength } from 'class-validator';
// REMOVA: import { Transform } from 'class-transformer';

export class LoginDto {
  @IsEmail()
  // REMOVA: @Transform(({ value }) => value.toLowerCase().trim())
  email: string;

  @IsString()
  @MinLength(1)
  password: string;
}
