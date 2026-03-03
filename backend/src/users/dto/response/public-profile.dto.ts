import { ApiProperty } from '@nestjs/swagger';

export class PublicProfileResponseDto {
  @ApiProperty({ description: 'ID único do usuário' })
  id: string;

  @ApiProperty({ description: 'Nome para exibição' })
  name: string | null;

  @ApiProperty({ description: 'Username único' })
  username: string;

  @ApiProperty({ description: 'Biografia do usuário', nullable: true })
  bio: string | null;

  @ApiProperty({ description: 'URL do avatar', nullable: true })
  avatar: string | null;

  @ApiProperty({ description: 'Total de likes recebidos' })
  totalLikes: number;

  @ApiProperty({ description: 'Contagem de posts públicos' })
  postsCount: number;

  @ApiProperty({ description: 'Data de criação da conta' })
  createdAt: Date;
}
