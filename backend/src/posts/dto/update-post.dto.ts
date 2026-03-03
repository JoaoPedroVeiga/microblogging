import { PartialType } from '@nestjs/swagger';
import { CreatePostDto } from './create-post.dto';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdatePostDto extends PartialType(CreatePostDto) {
  @ApiPropertyOptional({
    description: 'Título do post',
    example: 'Título atualizado',
  })
  title?: string;

  @ApiPropertyOptional({
    description: 'Conteúdo do post',
    example: 'Conteúdo atualizado...',
  })
  content?: string;

  @ApiPropertyOptional({
    description: 'URL da imagem do post',
    example: 'https://example.com/new-image.jpg',
  })
  image?: string;

  @ApiPropertyOptional({
    description: 'Se o post está publicado',
    example: false,
  })
  published?: boolean;

  @ApiPropertyOptional({
    description: 'Data de expiração do post (ISO 8601)',
    example: '2024-12-31T23:59:59Z',
  })
  expiredAt?: string;
}
