import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, IsUrl } from 'class-validator';
import { Transform } from 'class-transformer';

export class UpdateProfileDto {
  @ApiProperty({
    required: false,
    maxLength: 100,
    description: 'Nome para exibição',
    example: 'João da Silva',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(({ value }) => value?.trim())
  name?: string;

  @ApiProperty({
    required: false,
    maxLength: 500,
    description: 'Biografia do usuário',
    example: 'Desenvolvedor full-stack apaixonado por tecnologia',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(({ value }) => value?.trim())
  bio?: string;

  @ApiProperty({
    required: false,
    description: 'URL do avatar',
    example: 'https://cdn.example.com/avatars/user-123.jpg',
  })
  @IsOptional()
  @IsString()
  @IsUrl()
  avatar?: string;
}
