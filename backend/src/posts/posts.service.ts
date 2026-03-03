import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'prisma/prisma.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { QueryPostsDto, SortOption } from './dto/query-posts.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class PostsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, createPostDto: CreatePostDto) {
    console.log('📝 [PostsService.create] Iniciando criação de post');
    console.log('📝 userId:', userId);
    console.log('📝 createPostDto:', createPostDto);

    const { expiredAt, ...data } = createPostDto;

    console.log('📝 Dados para criação:', {
      ...data,
      authorId: userId,
      expiredAt: expiredAt ? new Date(expiredAt) : null,
    });

    try {
      const post = await this.prisma.post.create({
        data: {
          ...data,
          authorId: userId,
          expiredAt: expiredAt ? new Date(expiredAt) : null,
        },
        include: {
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
              likes: true,
              comments: true,
            },
          },
        },
      });

      console.log('✅ [PostsService.create] Post criado com sucesso:', post);
      return post;
    } catch (error) {
      console.error('❌ [PostsService.create] Erro ao criar post:', error);
      throw error;
    }
  }

  async findAll(query: QueryPostsDto) {
    console.log('🔍 [PostsService.findAll] Buscando posts com query:', query);

    const { page = 1, limit = 10, sort = SortOption.POPULAR, days } = query;
    const skip = (page - 1) * limit;

    console.log('🔍 Parâmetros processados:', {
      page,
      limit,
      sort,
      days,
      skip,
    });

    // Calcular data mínima se days for fornecido
    const minDate = days
      ? new Date(Date.now() - days * 24 * 60 * 60 * 1000)
      : null;

    console.log('🔍 minDate calculado:', minDate);

    // Construir where clause
    const where: any = {
      published: true,
      OR: [{ expiredAt: null }, { expiredAt: { gt: new Date() } }],
    };

    if (minDate) {
      where.createdAt = { gte: minDate };
    }

    console.log('🔍 WHERE clause para Prisma:', where);

    try {
      // Buscar posts com contagens
      console.log('🔍 Buscando posts do banco...');
      const postsWithCounts = await this.prisma.post.findMany({
        where,
        include: {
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
              likes: true,
              comments: true,
            },
          },
        },
      });

      console.log(`🔍 Encontrados ${postsWithCounts.length} posts no total`);

      // Ordenar posts - CORREÇÃO AQUI
      let sortedPosts = [...postsWithCounts]; // Criar cópia

      if (sort === SortOption.POPULAR) {
        console.log('🔍 Ordenando por popularidade...');
        // Ordenar por likes (desc) e depois por createdAt (desc) em caso de empate
        sortedPosts.sort((a, b) => {
          const likesA = a._count.likes;
          const likesB = b._count.likes;

          if (likesB !== likesA) {
            return likesB - likesA; // Mais likes primeiro
          }

          // Em caso de empate, ordenar por data de criação (mais recente primeiro)
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        });
      } else {
        console.log('🔍 Ordenando por data (mais recente primeiro)...');
        // Ordenar apenas por createdAt (desc) - para SortOption.RECENT
        sortedPosts.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
      }

      // Aplicar paginação
      const total = sortedPosts.length;
      const paginatedPosts = sortedPosts.slice(skip, skip + limit);

      console.log('🔍 Resultados paginados:', {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        postsNaPagina: paginatedPosts.length,
        primeiroPostPagina: paginatedPosts[0],
      });

      const result = {
        data: paginatedPosts,
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };

      console.log('✅ [PostsService.findAll] Retornando resultado:', result);
      return result;
    } catch (error) {
      console.error('❌ [PostsService.findAll] Erro ao buscar posts:', error);
      throw error;
    }
  }

  async findOne(id: string) {
    console.log('🔍 [PostsService.findOne] Buscando post com ID:', id);

    try {
      const post = await this.prisma.post.findUnique({
        where: { id },
        include: {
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
              likes: true,
              comments: true,
            },
          },
        },
      });

      console.log('🔍 Post encontrado:', post);

      if (!post) {
        console.log('❌ Post não encontrado');
        throw new NotFoundException('Post não encontrado');
      }

      // Verificar se o post está expirado
      if (post.expiredAt && post.expiredAt <= new Date()) {
        console.log('❌ Post expirado:', post.expiredAt);
        throw new NotFoundException('Post expirado');
      }

      console.log('✅ [PostsService.findOne] Post válido encontrado');
      return post;
    } catch (error) {
      console.error('❌ [PostsService.findOne] Erro:', error);
      throw error;
    }
  }

  async update(
    id: string,
    userId: string,
    userRole: UserRole,
    updatePostDto: UpdatePostDto,
  ) {
    console.log('✏️ [PostsService.update] Atualizando post:', {
      id,
      userId,
      userRole,
      updatePostDto,
    });

    try {
      const post = await this.prisma.post.findUnique({
        where: { id },
      });

      console.log('✏️ Post encontrado para atualização:', post);

      if (!post) {
        console.log('❌ Post não encontrado para atualização');
        throw new NotFoundException('Post não encontrado');
      }

      // Verificar permissão: apenas autor ou ADMIN pode atualizar
      console.log('✏️ Verificando permissões:', {
        postAuthorId: post.authorId,
        userId,
        userRole,
      });

      if (post.authorId !== userId && userRole !== UserRole.ADMIN) {
        console.log('❌ Usuário não tem permissão para atualizar');
        throw new ForbiddenException(
          'Você não tem permissão para atualizar este post',
        );
      }

      const { expiredAt, ...data } = updatePostDto;

      console.log('✏️ Dados para atualização:', {
        ...data,
        expiredAt:
          expiredAt !== undefined
            ? expiredAt
              ? new Date(expiredAt)
              : null
            : undefined,
      });

      const updatedPost = await this.prisma.post.update({
        where: { id },
        data: {
          ...data,
          expiredAt:
            expiredAt !== undefined
              ? expiredAt
                ? new Date(expiredAt)
                : null
              : undefined,
        },
        include: {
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
              likes: true,
              comments: true,
            },
          },
        },
      });

      console.log('✅ [PostsService.update] Post atualizado:', updatedPost);
      return updatedPost;
    } catch (error) {
      console.error('❌ [PostsService.update] Erro:', error);
      throw error;
    }
  }

  async remove(id: string, userId: string, userRole: UserRole) {
    console.log('🗑️ [PostsService.remove] Removendo post:', {
      id,
      userId,
      userRole,
    });

    try {
      const post = await this.prisma.post.findUnique({
        where: { id },
      });

      console.log('🗑️ Post encontrado para remoção:', post);

      if (!post) {
        console.log('❌ Post não encontrado para remoção');
        throw new NotFoundException('Post não encontrado');
      }

      // Verificar permissão: apenas autor ou ADMIN pode deletar
      console.log('🗑️ Verificando permissões:', {
        postAuthorId: post.authorId,
        userId,
        userRole,
      });

      if (post.authorId !== userId && userRole !== UserRole.ADMIN) {
        console.log('❌ Usuário não tem permissão para deletar');
        throw new ForbiddenException(
          'Você não tem permissão para deletar este post',
        );
      }

      await this.prisma.post.delete({
        where: { id },
      });

      console.log('✅ [PostsService.remove] Post deletado com sucesso');
      return { message: 'Post deletado com sucesso' };
    } catch (error) {
      console.error('❌ [PostsService.remove] Erro:', error);
      throw error;
    }
  }

  async markExpiredPosts() {
    console.log('⏰ [PostsService.markExpiredPosts] Marcando posts expirados');
    const now = new Date();
    console.log('⏰ Data atual:', now);

    try {
      const result = await this.prisma.post.updateMany({
        where: {
          expiredAt: {
            lte: now,
          },
          published: true,
        },
        data: {
          published: false,
        },
      });

      console.log('✅ [PostsService.markExpiredPosts] Resultado:', result);
      return {
        message: `${result.count} post(s) expirado(s) foram marcados como não publicados`,
        count: result.count,
      };
    } catch (error) {
      console.error('❌ [PostsService.markExpiredPosts] Erro:', error);
      throw error;
    }
  }

  async getExpiredPostsCount() {
    console.log(
      '📊 [PostsService.getExpiredPostsCount] Contando posts expirados',
    );
    const now = new Date();
    console.log('📊 Data atual:', now);

    try {
      const count = await this.prisma.post.count({
        where: {
          expiredAt: {
            lte: now,
          },
          published: true,
        },
      });

      console.log('📊 Total de posts expirados:', count);
      return count;
    } catch (error) {
      console.error('❌ [PostsService.getExpiredPostsCount] Erro:', error);
      throw error;
    }
  }
}
