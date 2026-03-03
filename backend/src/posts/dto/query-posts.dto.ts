import { IsOptional, IsInt, Min, Max, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export enum SortOption {
  POPULAR = 'popular',
  RECENT = 'recent',
}

export class QueryPostsDto {
  @ApiPropertyOptional({
    description: 'Número da página',
    example: 1,
    minimum: 1,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Page deve ser um número inteiro' })
  @Min(1, { message: 'Page deve ser maior ou igual a 1' })
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Quantidade de itens por página',
    example: 10,
    minimum: 1,
    maximum: 100,
    default: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limit deve ser um número inteiro' })
  @Min(1, { message: 'Limit deve ser maior ou igual a 1' })
  @Max(100, { message: 'Limit deve ser menor ou igual a 100' })
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Ordenação dos posts',
    enum: SortOption,
    example: 'popular',
    default: 'popular',
  })
  @IsOptional()
  @IsEnum(SortOption, { message: 'Sort deve ser "popular" ou "recent"' })
  sort?: SortOption = SortOption.POPULAR;

  @ApiPropertyOptional({
    description: 'Filtrar posts dos últimos X dias',
    example: 7,
    minimum: 1,
    maximum: 365,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Days deve ser um número inteiro' })
  @Min(1, { message: 'Days deve ser maior ou igual a 1' })
  @Max(365, { message: 'Days deve ser menor ou igual a 365' })
  days?: number;
}
