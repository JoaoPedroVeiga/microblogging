import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsOptional, Min, Max, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';

export class CommentsPaginationDto {
  @ApiProperty({
    description: 'Número da página',
    default: 1,
    minimum: 1,
    required: false,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @ApiProperty({
    description: 'Quantidade de itens por página',
    default: 20,
    minimum: 1,
    maximum: 100,
    required: false,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number = 20;

  @ApiProperty({
    description: 'Ordenação por data (asc ou desc)',
    enum: ['asc', 'desc'],
    default: 'desc',
    required: false,
  })
  @IsOptional()
  @IsEnum(['asc', 'desc'])
  order?: 'asc' | 'desc' = 'desc';

  @ApiProperty({
    description: 'Incluir respostas dos comentários',
    default: true,
    required: false,
  })
  @Type(() => Boolean)
  @IsOptional()
  includeReplies?: boolean = true;
}
