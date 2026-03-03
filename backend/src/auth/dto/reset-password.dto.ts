import {
  IsString,
  MinLength,
  Matches,
  MaxLength,
  IsNotEmpty,
  IsStrongPassword,
  ValidateIf,
  IsOptional,
} from 'class-validator';
import { Transform, TransformFnParams } from 'class-transformer';

export class ResetPasswordDto {
  @IsString({ message: 'Token deve ser uma string' })
  @IsNotEmpty({ message: 'Token é obrigatório' })
  @MinLength(32, { message: 'Token deve ter no mínimo 32 caracteres' })
  @Transform(({ value }: TransformFnParams) => value?.trim())
  token: string;

  @IsString({ message: 'Nova senha deve ser uma string' })
  @IsNotEmpty({ message: 'Nova senha é obrigatória' })
  @MinLength(8, { message: 'Nova senha deve ter no mínimo 8 caracteres' })
  @MaxLength(100, { message: 'Nova senha deve ter no máximo 100 caracteres' })
  @Transform(({ value }: TransformFnParams) => value?.trim())
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&.#_\-+=])[A-Za-z\d@$!%*?&.#_\-+=]{8,}$/,
    {
      message:
        'A senha deve conter pelo menos: uma letra maiúscula, uma minúscula, um número e um caractere especial (@$!%*?&.#_-+=)',
    },
  )
  newPassword: string;

  @IsString({ message: 'Confirmação de senha deve ser uma string' })
  @IsNotEmpty({ message: 'Confirmação de senha é obrigatória' })
  @ValidateIf((o) => o.newPassword !== o.confirmPassword)
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/,
    {
      message: 'As senhas não coincidem',
    },
  )
  @Transform(({ value }: TransformFnParams) => value?.trim())
  confirmPassword: string;
}
