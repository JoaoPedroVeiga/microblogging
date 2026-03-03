import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'prisma/prisma.service';
import { SearchPostsDto } from './dto/request/search-posts.dto';
import {
  SearchResponseDto,
  PostSearchResultDto,
} from './dto/response/search-result.dto';

@Injectable()
export class SearchService {
  private readonly logger = new Logger(SearchService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Busca posts por título e conteúdo
   * Usa ILIKE para busca case-insensitive
   */
  async searchPosts(searchDto: SearchPostsDto): Promise<SearchResponseDto> {
    const { query, page = 1, limit = 10 } = searchDto;

    this.logger.debug(
      `Buscando posts: "${query}" - Página ${page}, Limite ${limit}`,
    );

    // Calcula offset
    const offset = (page - 1) * limit;

    try {
      // Busca posts com filtro ILIKE em title e content
      const [posts, totalCount] = await Promise.all([
        this.prisma.post.findMany({
          where: {
            published: true, // Apenas posts publicados
            OR: [
              {
                title: {
                  contains: query,
                  mode: 'insensitive', // ILIKE
                },
              },
              {
                content: {
                  contains: query,
                  mode: 'insensitive',
                },
              },
            ],
          },
          select: {
            id: true,
            title: true,
            content: true,
            image: true,
            likesCount: true,
            createdAt: true,
            author: {
              select: {
                id: true,
                username: true,
                name: true,
                avatar: true,
              },
            },
            _count: {
              select: {
                comments: true,
              },
            },
          },
          orderBy: [
            { createdAt: 'desc' }, // Mais recentes primeiro
          ],
          take: limit,
          skip: offset,
        }),
        this.prisma.post.count({
          where: {
            published: true,
            OR: [
              {
                title: {
                  contains: query,
                  mode: 'insensitive',
                },
              },
              {
                content: {
                  contains: query,
                  mode: 'insensitive',
                },
              },
            ],
          },
        }),
      ]);

      // Transforma resultados
      const results: PostSearchResultDto[] = posts.map((post) => ({
        id: post.id,
        title: post.title,
        excerpt: this.extractExcerpt(post.content, query),
        image: post.image,
        likesCount: post.likesCount,
        commentsCount: post._count.comments,
        author: {
          id: post.author.id,
          username: post.author.username,
          name: post.author.name,
          avatar: post.author.avatar,
        },
        createdAt: post.createdAt,
      }));

      // Calcula paginação
      const totalPages = Math.ceil(totalCount / limit);
      const hasNext = page < totalPages;
      const hasPrev = page > 1;

      this.logger.debug(
        `Busca concluída: ${results.length} resultados de ${totalCount} total`,
      );

      return {
        results,
        page,
        limit,
        total: totalCount,
        totalPages,
        hasNext,
        hasPrev,
      };
    } catch (error) {
      this.logger.error(`Erro na busca: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Extrai um trecho relevante do conteúdo com destaque para o termo buscado
   */
  private extractExcerpt(
    content: string,
    query: string,
    length: number = 150,
  ): string | null {
    if (!content) return null;

    const searchTerm = query.toLowerCase();
    const contentLower = content.toLowerCase();

    // Encontra a primeira ocorrência do termo
    const index = contentLower.indexOf(searchTerm);

    if (index === -1) {
      // Se não encontrar, retorna início do conteúdo
      return content.length > length
        ? `${content.substring(0, length)}...`
        : content;
    }

    // Extrai trecho ao redor do termo
    const start = Math.max(0, index - 50);
    const end = Math.min(content.length, index + searchTerm.length + 100);

    let excerpt = content.substring(start, end);

    // Adiciona ellipsis se necessário
    if (start > 0) excerpt = `...${excerpt}`;
    if (end < content.length) excerpt = `${excerpt}...`;

    return excerpt;
  }

  /**
   * Busca rápida para autocomplete (opcional)
   */
  async autocomplete(
    query: string,
    limit: number = 5,
  ): Promise<{ id: string; title: string }[]> {
    if (!query || query.trim().length < 2) {
      return [];
    }

    const cleanQuery = query.trim();

    const posts = await this.prisma.post.findMany({
      where: {
        published: true,
        title: {
          contains: cleanQuery,
          mode: 'insensitive',
        },
      },
      select: {
        id: true,
        title: true,
      },
      orderBy: {
        likesCount: 'desc', // Posts mais curtidos primeiro
      },
      take: limit,
    });

    return posts;
  }
}
