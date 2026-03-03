import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsInt, Min, Max } from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class SearchPostsDto {
  @ApiProperty({
    description: 'Termo de busca',
    example: 'nestjs tutorial',
    required: true,
  })
  @IsString()
  @Transform(({ value }) => value?.trim())
  query: string;

  @ApiProperty({
    description: 'Página atual',
    example: 1,
    default: 1,
    required: false,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @ApiProperty({
    description: 'Resultados por página',
    example: 10,
    default: 10,
    maximum: 50,
    required: false,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  @Type(() => Number)
  limit?: number = 10;
}
