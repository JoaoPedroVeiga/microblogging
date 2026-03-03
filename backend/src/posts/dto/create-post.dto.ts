import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  IsDateString,
  MinLength,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePostDto {
  @ApiProperty({
    description: 'Título do post',
    example: 'Meu primeiro post',
    minLength: 3,
    maxLength: 200,
  })
  @IsString({ message: 'Título deve ser uma string' })
  @IsNotEmpty({ message: 'Título é obrigatório' })
  @MinLength(3, { message: 'Título deve ter no mínimo 3 caracteres' })
  @MaxLength(200, { message: 'Título deve ter no máximo 200 caracteres' })
  title: string;

  @ApiProperty({
    description: 'Conteúdo do post',
    example: 'Este é o conteúdo do meu post...',
    minLength: 10,
  })
  @IsString({ message: 'Conteúdo deve ser uma string' })
  @IsNotEmpty({ message: 'Conteúdo é obrigatório' })
  @MinLength(10, { message: 'Conteúdo deve ter no mínimo 10 caracteres' })
  content: string;

  @ApiPropertyOptional({
    description: 'URL da imagem do post',
    example: 'https://example.com/image.jpg',
  })
  @IsString({ message: 'Imagem deve ser uma string' })
  @IsOptional()
  image?: string;

  @ApiPropertyOptional({
    description: 'Se o post está publicado',
    example: true,
    default: true,
  })
  @IsBoolean({ message: 'Published deve ser um booleano' })
  @IsOptional()
  published?: boolean;

  @ApiPropertyOptional({
    description: 'Data de expiração do post (ISO 8601)',
    example: '2024-12-31T23:59:59Z',
  })
  @IsDateString({}, { message: 'Data de expiração deve ser uma data válida' })
  @IsOptional()
  expiredAt?: string;
}
