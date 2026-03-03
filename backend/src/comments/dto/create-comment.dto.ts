import { IsString, IsNotEmpty, IsOptional, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCommentDto {
  @ApiProperty({
    description: 'Conteúdo do comentário',
    example: 'Ótimo post! Muito informativo.',
    maxLength: 1000,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  content: string;

  @ApiProperty({
    description: 'ID do comentário pai (para respostas)',
    example: 'clp1234567890',
    required: false,
  })
  @IsString()
  @IsOptional()
  parentId?: string;
}
