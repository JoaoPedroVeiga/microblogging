// src/likes/likes.controller.ts
import { LikesService } from './likes.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { LikeResponseDto } from './dto/create-like.dto';
import {
  Controller,
  Get,
  Param,
  Post,
  Request,
  UseGuards,
  Logger,
} from '@nestjs/common';

@Controller('posts')
export class LikesController {
  private readonly logger = new Logger(LikesController.name);

  constructor(private readonly likesService: LikesService) {}

  @Post(':id/like')
  @UseGuards(JwtAuthGuard)
  async likePost(
    @Param('id') postId: string,
    @Request() req,
  ): Promise<LikeResponseDto> {
    // DEBUG COMPLETO
    this.logger.debug(
      '\n🚨🚨🚨 ========== LIKE REQUEST DEBUG ========== 🚨🚨🚨',
    );
    this.logger.debug(`📍 1. Post ID recebido: ${postId}`);
    this.logger.debug(
      `📍 2. req.user completo: ${JSON.stringify(req.user, null, 2)}`,
    );
    this.logger.debug(`📍 3. req.user?.id: ${req.user?.id}`);
    this.logger.debug(`📍 4. req.user?.sub: ${req.user?.sub}`);
    this.logger.debug(`📍 5. Tipo de req.user: ${typeof req.user}`);
    this.logger.debug(
      `📍 6. Todas chaves de req.user: ${Object.keys(req.user || {})}`,
    );
    this.logger.debug('🚨🚨🚨 ========== END DEBUG ========== 🚨🚨🚨\n');

    // DECODIFICA O TOKEN PARA DEBUG
    const authHeader = req.headers.authorization;
    if (authHeader) {
      try {
        const token = authHeader.replace('Bearer ', '');
        const payload = JSON.parse(
          Buffer.from(token.split('.')[1], 'base64').toString(),
        );
        this.logger.debug(
          `🔐 Token payload decodificado: ${JSON.stringify(payload)}`,
        );
        this.logger.debug(`🔐 User ID no token (sub): ${payload.sub}`);
      } catch (e) {
        this.logger.error(`Erro ao decodificar token: ${e.message}`);
      }
    }

    // SOLUÇÃO: Sempre use sub (onde está o ID no seu token)
    const userId = req.user?.sub; // ← IMPORTANTE: use sub, não id!

    if (!userId) {
      this.logger.error('❌❌❌ ERRO CRÍTICO: req.user.sub é undefined!');
      this.logger.error(`❌ req.user: ${JSON.stringify(req.user)}`);
      this.logger.error(
        `❌ Headers authorization: ${req.headers.authorization}`,
      );
      throw new Error('Usuário não autenticado - ID não encontrado no token');
    }

    this.logger.log(`✅ Usando userId do token (sub): ${userId}`);
    this.logger.log(`✅ Dar like no post: ${postId}`);

    return this.likesService.likePost(userId, postId);
  }

  @Post(':id/unlike')
  @UseGuards(JwtAuthGuard)
  async unlikePost(
    @Param('id') postId: string,
    @Request() req,
  ): Promise<LikeResponseDto> {
    this.logger.debug(`Unlike request para post: ${postId}`);

    // Use sub, não id
    const userId = req.user?.sub;

    if (!userId) {
      throw new Error('Usuário não autenticado');
    }

    this.logger.log(`✅ Remover like - userId: ${userId}, postId: ${postId}`);
    return this.likesService.unlikePost(userId, postId);
  }

  @Get(':id/likes')
  async getPostLikes(@Param('id') postId: string) {
    this.logger.log(`Obtendo likes do post: ${postId}`);
    return this.likesService.getPostLikes(postId);
  }

  @Get(':id/like-status')
  @UseGuards(JwtAuthGuard)
  async getLikeStatus(@Param('id') postId: string, @Request() req) {
    this.logger.debug(`Verificando status de like para post: ${postId}`);

    // Use sub, não id
    const userId = req.user?.sub;

    if (!userId) {
      throw new Error('Usuário não autenticado');
    }

    return this.likesService.getUserLike(userId, postId);
  }
}
