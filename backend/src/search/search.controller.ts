// src/search/search.controller.ts (ATUALIZADO)
import {
  Controller,
  Get,
  Query,
  BadRequestException, // ← Adicione esta importação
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { SearchService } from './search.service';
import { SearchPostsDto } from './dto/request/search-posts.dto';
import { SearchResponseDto } from './dto/response/search-result.dto';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('Search')
@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  @Public()
  @ApiOperation({
    summary: 'Buscar posts por termo',
    description:
      'Busca posts publicados por título e conteúdo. Case-insensitive.',
  })
  @ApiQuery({
    name: 'query',
    description: 'Termo de busca',
    required: true,
    example: 'nestjs',
  })
  @ApiQuery({
    name: 'page',
    description: 'Número da página',
    required: false,
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    description: 'Resultados por página (máx: 50)',
    required: false,
    example: 10,
  })
  @ApiResponse({
    status: 200,
    description: 'Resultados da busca',
    type: SearchResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Query muito curta ou parâmetros inválidos',
  })
  async searchPosts(
    @Query() searchDto: SearchPostsDto,
  ): Promise<SearchResponseDto> {
    // Validação adicional - use BadRequestException em vez de Error
    if (searchDto.query.trim().length < 2) {
      throw new BadRequestException('Query deve ter pelo menos 2 caracteres');
    }

    // Garante que page e limit tenham valores padrão se não forem fornecidos
    const page = searchDto.page || 1;
    const limit = searchDto.limit || 10;

    return this.searchService.searchPosts({
      query: searchDto.query,
      page,
      limit,
    });
  }

  @Get('autocomplete')
  @Public()
  @ApiOperation({
    summary: 'Autocomplete para busca',
    description: 'Sugestões rápidas para autocomplete na busca',
  })
  @ApiQuery({
    name: 'query',
    description: 'Termo parcial para autocomplete',
    required: true,
    example: 'nest',
  })
  @ApiQuery({
    name: 'limit',
    description: 'Número máximo de sugestões',
    required: false,
    example: 5,
  })
  @ApiResponse({
    status: 200,
    description: 'Sugestões para autocomplete',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
        },
      },
    },
  })
  async autocomplete(
    @Query('query') query: string,
    @Query('limit') limit: number = 5,
  ): Promise<{ id: string; title: string }[]> {
    if (!query || query.trim().length < 2) {
      return [];
    }

    return this.searchService.autocomplete(query, limit);
  }
}
