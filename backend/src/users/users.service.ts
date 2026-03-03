import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from 'prisma/prisma.service';
import { PublicProfileResponseDto } from './dto/response/public-profile.dto';
import { PrivateProfileResponseDto } from './dto/response/private-profile.dto';
import { UpdateProfileDto } from './dto/request/update-profile.dto';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * GET /user/:id — Perfil público
   * Retorna: name, username, bio, avatar, totalLikes, postsCount
   */
  async getPublicProfile(userId: string): Promise<PublicProfileResponseDto> {
    this.logger.debug(`Buscando perfil público do usuário: ${userId}`);

    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        username: true,
        bio: true,
        avatar: true,
        totalLikes: true,
        createdAt: true,
        _count: {
          select: {
            posts: {
              where: { published: true }, // Apenas posts públicos
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    return {
      id: user.id,
      name: user.name,
      username: user.username,
      bio: user.bio,
      avatar: user.avatar,
      totalLikes: user.totalLikes,
      postsCount: user._count.posts,
      createdAt: user.createdAt,
    };
  }

  /**
   * GET /user/me — Perfil próprio (completo)
   * NUNCA retorna: password, refreshToken
   */
  async getMyProfile(userId: string): Promise<PrivateProfileResponseDto> {
    console.log(
      '\n🔵🔵🔵 ========== GET MY PROFILE INICIADO ========== 🔵🔵🔵',
    );
    console.log(`🔵 [1] Parâmetro recebido: "${userId}"`);
    console.log(`🔵 [2] Tipo: ${typeof userId}`);
    console.log(`🔵 [3] Comprimento: ${userId.length}`);

    // Limpa espaços
    const cleanId = userId.trim();
    console.log(`🔵 [4] Após trim(): "${cleanId}"`);
    console.log(
      `🔵 [5] São iguais? ${cleanId === userId ? '✅ SIM' : '❌ NÃO'}`,
    );

    console.log(`🔵 [6] ID esperado: "cmj0fylis0000lecwm24b7itl"`);
    console.log(
      `🔵 [7] São iguais? ${cleanId === 'cmj0fylis0000lecwm24b7itl' ? '✅ SIM' : '❌ NÃO'}`,
    );

    try {
      console.log('\n🔵 [8] FAZENDO BUSCA NO BANCO...');

      // BUSCA 1: Apenas para verificar existência
      const userExists = await this.prisma.user.findUnique({
        where: { id: cleanId },
        select: { id: true },
      });

      console.log(`🔵 [9] Usuário existe? ${userExists ? '✅ SIM' : '❌ NÃO'}`);

      if (!userExists) {
        console.log(
          '🔴🔴🔴 ERRO CRÍTICO: Usuário não encontrado na busca simples!',
        );

        // Debug: mostra TODOS os usuários
        const allUsers = await this.prisma.user.findMany({
          select: { id: true, email: true, isActive: true },
        });
        console.log('🔴 Todos usuários no banco:', allUsers);

        throw new NotFoundException(
          `Usuário não encontrado com ID: ${cleanId}`,
        );
      }

      console.log(`🟢 [10] Usuário EXISTE! ID: ${userExists.id}`);

      // BUSCA 2: Completa (como está no seu código atual)
      console.log('\n🔵 [11] Fazendo busca COMPLETA...');

      const user = await this.prisma.user.findUnique({
        where: {
          id: cleanId,
          isActive: true,
        },
        select: {
          id: true,
          email: true,
          name: true,
          username: true,
          bio: true,
          avatar: true,
          role: true,
          totalLikes: true,
          isActive: true,
          lastLogin: true,
          createdAt: true,
          _count: {
            select: {
              posts: true,
              comments: true,
            },
          },
        },
      });

      console.log(
        `🔵 [12] Busca completa resultado: ${user ? '✅ SUCESSO' : '❌ FALHA'}`,
      );

      if (!user) {
        console.log('🔴🔴🔴 ESTADO ESTRANHO:');
        console.log('🔴 - Busca simples: ENCONTROU');
        console.log('🔴 - Busca completa: NÃO ENCONTROU');
        console.log(
          '🔴 Possível causa: isActive = false ou problema no select',
        );

        // Verifica isActive
        const checkActive = await this.prisma.user.findUnique({
          where: { id: cleanId },
          select: { isActive: true },
        });

        console.log(
          `🔴 Usuário está ativo? ${checkActive?.isActive ? '✅ SIM' : '❌ NÃO'}`,
        );

        throw new NotFoundException('Usuário não encontrado na busca completa');
      }

      console.log('🟢🟢🟢 BUSCA COMPLETA SUCESSO! 🟢🟢🟢');
      console.log(`🟢 ID: ${user.id}`);
      console.log(`🟢 Email: ${user.email}`);
      console.log(`🟢 Ativo: ${user.isActive}`);
      console.log(`🟢 Posts: ${user._count?.posts || 0}`);

      // Transformação
      const result = {
        id: user.id,
        email: user.email,
        name: user.name,
        username: user.username,
        bio: user.bio,
        avatar: user.avatar,
        role: user.role,
        totalLikes: user.totalLikes,
        isActive: user.isActive,
        lastLogin: user.lastLogin,
        createdAt: user.createdAt,
        postsCount: user._count?.posts || 0,
        commentsCount: user._count?.comments || 0,
      };

      console.log(
        '\n🔵🔵🔵 ========== GET MY PROFILE FINALIZADO ========== 🔵🔵🔵',
      );

      return result;
    } catch (error) {
      console.log('\n🔴🔴🔴 ERRO CAPTURADO 🔴🔴🔴');
      console.log(`🔴 Mensagem: ${error.message}`);
      console.log(`🔴 Stack: ${error.stack}`);
      console.log('🔴🔴🔴\n');

      // Propaga o erro
      throw error;
    }
  }

  /**
   * PUT /user/me — Atualizar perfil
   */
  async updateProfile(
    userId: string,
    updateData: UpdateProfileDto,
  ): Promise<PrivateProfileResponseDto> {
    this.logger.debug(`Atualizando perfil do usuário: ${userId}`);

    // Validações
    if (updateData.bio && updateData.bio.length > 500) {
      throw new NotFoundException(
        'Biografia muito longa (máx: 500 caracteres)',
      );
    }

    try {
      const updatedUser = await this.prisma.user.update({
        where: {
          id: userId,
          isActive: true,
        },
        data: {
          name: updateData.name || null,
          bio: updateData.bio || null,
          avatar: updateData.avatar || null,
          updatedAt: new Date(),
        },
        select: {
          id: true,
          email: true,
          name: true,
          username: true,
          bio: true,
          avatar: true,
          role: true,
          totalLikes: true,
          isActive: true,
          lastLogin: true,
          createdAt: true,
          _count: {
            select: {
              posts: true,
              comments: true,
            },
          },
        },
      });

      this.logger.log(`Perfil atualizado com sucesso: ${userId}`);

      return {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        username: updatedUser.username,
        bio: updatedUser.bio,
        avatar: updatedUser.avatar,
        role: updatedUser.role,
        totalLikes: updatedUser.totalLikes,
        isActive: updatedUser.isActive,
        lastLogin: updatedUser.lastLogin,
        createdAt: updatedUser.createdAt,
        postsCount: updatedUser._count.posts,
        commentsCount: updatedUser._count.comments,
      };
    } catch (error) {
      if (error.code === 'P2025') {
        // Prisma: Record not found
        throw new NotFoundException('Usuário não encontrado');
      }
      throw error;
    }
  }

  /**
   * GET /user/:id/likes — Total de likes (agregado)
   */
  async getUserLikesStats(userId: string) {
    this.logger.debug(`Buscando estatísticas de likes do usuário: ${userId}`);

    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
        isActive: true,
      },
      select: {
        id: true,
        username: true,
        totalLikes: true, // Likes RECEBIDOS
        _count: {
          select: {
            likes: true, // Likes DADOS
          },
        },
        // Últimos 5 likes dados (opcional)
        likes: {
          take: 5,
          orderBy: { createdAt: 'desc' },
          select: {
            createdAt: true,
            post: {
              select: {
                id: true,
                title: true,
                author: {
                  select: {
                    username: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    return {
      userId: user.id,
      username: user.username,
      totalLikesReceived: user.totalLikes,
      totalLikesGiven: user._count.likes,
      recentLikes: user.likes.map((like) => ({
        postId: like.post.id,
        postTitle: like.post.title,
        author: like.post.author.username,
        likedAt: like.createdAt,
      })),
    };
  }

  /**
   * Upload de avatar (separado do update geral)
   */
  async uploadAvatar(userId: string, file: Express.Multer.File) {
    this.logger.debug(`Upload de avatar para usuário: ${userId}`);

    if (!file) {
      throw new NotFoundException('Nenhum arquivo enviado');
    }

    // Validações do arquivo
    const allowedMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedMimes.includes(file.mimetype)) {
      throw new NotFoundException('Tipo de arquivo não suportado');
    }

    if (file.size > 5 * 1024 * 1024) {
      // 5MB
      throw new NotFoundException('Arquivo muito grande (máx: 5MB)');
    }

    // Em produção, enviar para CDN/S3
    const avatarUrl = `/uploads/avatars/${file.filename}`;

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        avatar: avatarUrl,
        updatedAt: new Date(),
      },
    });

    this.logger.log(`Avatar atualizado: ${userId}`);

    return { avatarUrl };
  }
}
