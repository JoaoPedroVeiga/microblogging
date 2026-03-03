import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { PublicProfileResponseDto } from './public-profile.dto';

export class PrivateProfileResponseDto extends PublicProfileResponseDto {
  @ApiProperty({ description: 'Email do usuário' })
  email: string;

  @ApiProperty({ enum: UserRole, description: 'Role do usuário' })
  role: UserRole;

  @ApiProperty({ description: 'Último login', nullable: true })
  lastLogin: Date | null;

  @ApiProperty({ description: 'Conta está ativa' })
  isActive: boolean;

  @ApiProperty({ description: 'Contagem de comentários' })
  commentsCount: number;
}
