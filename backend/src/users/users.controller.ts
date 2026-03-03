import {
  Controller,
  Get,
  Put,
  Post,
  Body,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  HttpCode,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
  ApiParam,
} from '@nestjs/swagger';

import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/request/update-profile.dto';
import { PublicProfileResponseDto } from './dto/response/public-profile.dto';
import { PrivateProfileResponseDto } from './dto/response/private-profile.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { PrismaService } from 'prisma/prisma.service'; // Importe o PrismaService

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly prisma: PrismaService, // Injete o PrismaService
  ) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obter perfil próprio (completo)' })
  @ApiResponse({
    status: 200,
    description: 'Perfil próprio encontrado',
    type: PrivateProfileResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Não autenticado',
  })
  @ApiResponse({
    status: 404,
    description: 'Usuário não encontrado',
  })
  async getMyProfile(
    @CurrentUser('id') userId: string,
  ): Promise<PrivateProfileResponseDto> {
    return this.usersService.getMyProfile(userId);
  }

  /**
   * NOVO ENDPOINT: GET /users/by-username/:username
   * Busca perfil público pelo username
   */
  @Get('by-username/:username')
  @Public()
  @ApiOperation({ summary: 'Obter perfil público de um usuário pelo username' })
  @ApiParam({
    name: 'username',
    description: 'Username do usuário',
    example: 'joaosilva',
  })
  @ApiResponse({
    status: 200,
    description: 'Perfil público encontrado',
    type: PublicProfileResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Usuário não encontrado',
  })
  async getProfileByUsername(
    @Param('username') username: string,
  ): Promise<PublicProfileResponseDto> {
    // Primeiro busca o user pelo username
    const user = await this.prisma.user.findUnique({
      where: { username },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    // Depois retorna o perfil público
    return this.usersService.getPublicProfile(user.id);
  }

  /**
   * GET /users/:id — Perfil público por ID
   */
  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Obter perfil público de um usuário por ID' })
  @ApiParam({
    name: 'id',
    description: 'ID do usuário',
    example: 'cmj0fylis0000lecwm24b7itl',
  })
  @ApiResponse({
    status: 200,
    description: 'Perfil público encontrado',
    type: PublicProfileResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Usuário não encontrado',
  })
  async getPublicProfile(
    @Param('id') userId: string,
  ): Promise<PublicProfileResponseDto> {
    return this.usersService.getPublicProfile(userId);
  }

  /**
   * PUT /users/me — Atualizar perfil
   */
  @Put('me')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar perfil próprio' })
  @ApiResponse({
    status: 200,
    description: 'Perfil atualizado com sucesso',
    type: PrivateProfileResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Dados inválidos',
  })
  @ApiResponse({
    status: 401,
    description: 'Não autenticado',
  })
  @ApiResponse({
    status: 404,
    description: 'Usuário não encontrado',
  })
  async updateProfile(
    @CurrentUser('id') userId: string,
    @Body() updateData: UpdateProfileDto,
  ): Promise<PrivateProfileResponseDto> {
    return this.usersService.updateProfile(userId, updateData);
  }

  /**
   * POST /users/me/avatar — Upload de avatar
   */
  @Post('me/avatar')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('avatar'))
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Arquivo de imagem para avatar',
    schema: {
      type: 'object',
      properties: {
        avatar: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiOperation({ summary: 'Upload de avatar' })
  @ApiResponse({
    status: 200,
    description: 'Avatar atualizado com sucesso',
    schema: {
      type: 'object',
      properties: {
        avatarUrl: { type: 'string' },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Arquivo inválido',
  })
  @ApiResponse({
    status: 401,
    description: 'Não autenticado',
  })
  async uploadAvatar(
    @CurrentUser('id') userId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.usersService.uploadAvatar(userId, file);
  }

  /**
   * GET /users/:id/likes — Estatísticas de likes
   */
  @Get(':id/likes')
  @Public()
  @ApiOperation({ summary: 'Obter estatísticas de likes de um usuário' })
  @ApiParam({
    name: 'id',
    description: 'ID do usuário',
  })
  @ApiResponse({
    status: 200,
    description: 'Estatísticas encontradas',
    schema: {
      type: 'object',
      properties: {
        userId: { type: 'string' },
        username: { type: 'string' },
        totalLikesReceived: { type: 'number' },
        totalLikesGiven: { type: 'number' },
        recentLikes: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              postId: { type: 'string' },
              postTitle: { type: 'string' },
              author: { type: 'string' },
              likedAt: { type: 'string', format: 'date-time' },
            },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Usuário não encontrado',
  })
  async getUserLikesStats(@Param('id') userId: string) {
    return this.usersService.getUserLikesStats(userId);
  }
}
