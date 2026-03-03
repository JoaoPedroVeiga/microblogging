import { ApiProperty } from '@nestjs/swagger';

export class PostSearchResultDto {
  @ApiProperty({ description: 'ID do post' })
  id: string;

  @ApiProperty({ description: 'Título do post' })
  title: string;

  @ApiProperty({ description: 'Trecho do conteúdo relevante', nullable: true })
  excerpt: string | null;

  @ApiProperty({ description: 'URL da imagem', nullable: true })
  image: string | null;

  @ApiProperty({ description: 'Total de likes' })
  likesCount: number;

  @ApiProperty({ description: 'Total de comentários' })
  commentsCount: number;

  @ApiProperty({ description: 'Autor do post' })
  author: {
    id: string;
    username: string;
    name: string | null;
    avatar: string | null;
  };

  @ApiProperty({ description: 'Data de criação' })
  createdAt: Date;
}

export class SearchResponseDto {
  @ApiProperty({
    description: 'Resultados da busca',
    type: [PostSearchResultDto],
  })
  results: PostSearchResultDto[];

  @ApiProperty({ description: 'Página atual' })
  page: number;

  @ApiProperty({ description: 'Limite por página' })
  limit: number;

  @ApiProperty({ description: 'Total de resultados' })
  total: number;

  @ApiProperty({ description: 'Total de páginas' })
  totalPages: number;

  @ApiProperty({ description: 'Tem próxima página?' })
  hasNext: boolean;

  @ApiProperty({ description: 'Tem página anterior?' })
  hasPrev: boolean;
}
