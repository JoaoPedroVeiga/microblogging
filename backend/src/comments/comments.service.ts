import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';

import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';
import { CommentsPaginationDto } from './dto/comments-pagination.dto';
import { UserPayload } from '../shared/interfaces/user-payload.interface';
import { PrismaService } from 'prisma/prisma.service';

@Injectable()
export class CommentsService {
  constructor(private prisma: PrismaService) {}

  async create(
    postId: string,
    createCommentDto: CreateCommentDto,
    userId: string,
  ) {
    // Verifica se o post existe
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
    });

    if (!post) {
      throw new NotFoundException('Post não encontrado');
    }

    // Verifica se o post está publicado
    if (!post.published) {
      throw new BadRequestException('Post não está publicado');
    }

    // Se for uma resposta, verifica se o comentário pai existe e pertence ao mesmo post
    if (createCommentDto.parentId) {
      const parentComment = await this.prisma.comment.findFirst({
        where: {
          id: createCommentDto.parentId,
          postId: postId,
        },
      });

      if (!parentComment) {
        throw new NotFoundException(
          'Comentário pai não encontrado ou não pertence a este post',
        );
      }

      // Verifica se não está respondendo a uma resposta (máximo 2 níveis)
      // Agora acessamos parentId de forma segura
      const parentCommentWithParent = await this.prisma.comment.findUnique({
        where: { id: parentComment.id },
        select: { parentId: true },
      });

      if (parentCommentWithParent?.parentId) {
        throw new BadRequestException(
          'Não é possível responder a uma resposta. Máximo de 2 níveis permitidos.',
        );
      }
    }

    // Cria o comentário
    const commentData: any = {
      content: createCommentDto.content,
      userId,
      postId,
    };

    // Adiciona parentId apenas se fornecido
    if (createCommentDto.parentId) {
      commentData.parentId = createCommentDto.parentId;
    }

    const comment = await this.prisma.comment.create({
      data: commentData,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            name: true,
            avatar: true,
            role: true,
          },
        },
        post: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    return comment;
  }

  async findAllByPost(postId: string, paginationDto: CommentsPaginationDto) {
    const { page = 1, limit = 20, order = 'desc' } = paginationDto;
    const skip = (page - 1) * limit;

    // Verifica se o post existe
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, published: true },
    });

    if (!post) {
      throw new NotFoundException('Post não encontrado');
    }

    // Pega apenas comentários de primeiro nível (sem parentId)
    const where = {
      postId,
      parentId: null,
    };

    const [comments, total] = await Promise.all([
      this.prisma.comment.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              username: true,
              name: true,
              avatar: true,
              role: true,
            },
          },
          // Inclui respostas usando a relação definida no schema
          _count: {
            select: {
              replies: true,
            },
          },
          // Para pegar as respostas, fazemos uma consulta separada
        },
        orderBy: {
          createdAt: order,
        },
        skip,
        take: limit,
      }),
      this.prisma.comment.count({ where }),
    ]);

    // Para cada comentário, buscar as respostas
    const commentsWithReplies = await Promise.all(
      comments.map(async (comment) => {
        const replies = await this.prisma.comment.findMany({
          where: { parentId: comment.id },
          include: {
            user: {
              select: {
                id: true,
                username: true,
                name: true,
                avatar: true,
                role: true,
              },
            },
          },
          orderBy: {
            createdAt: 'asc',
          },
        });

        return {
          ...comment,
          replies,
        };
      }),
    );

    const totalPages = Math.ceil(total / limit);

    return {
      comments: commentsWithReplies,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  async findOne(id: string) {
    const comment = await this.prisma.comment.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            name: true,
            avatar: true,
            role: true,
          },
        },
        post: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    if (!comment) {
      throw new NotFoundException('Comentário não encontrado');
    }

    // Buscar respostas separadamente
    const replies = await this.prisma.comment.findMany({
      where: { parentId: comment.id },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            name: true,
            avatar: true,
            role: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    return {
      ...comment,
      replies,
    };
  }

  async update(
    id: string,
    updateCommentDto: UpdateCommentDto,
    user: UserPayload,
  ) {
    const comment = await this.findOne(id);

    // Verifica se o usuário é o autor ou ADMIN/MODERATOR
    // Acessa user.id corretamente
    const userId =
      typeof user === 'object' && 'id' in user
        ? user.id
        : user['sub'] || user['id'];

    if (
      comment.userId !== userId &&
      user.role !== 'ADMIN' &&
      user.role !== 'MODERATOR'
    ) {
      throw new ForbiddenException(
        'Você não tem permissão para editar este comentário',
      );
    }

    // Não permite alterar o parentId após criação
    if (updateCommentDto.parentId !== undefined) {
      delete updateCommentDto.parentId;
    }

    const updatedComment = await this.prisma.comment.update({
      where: { id },
      data: {
        content: updateCommentDto.content,
        updatedAt: new Date(),
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            name: true,
            avatar: true,
            role: true,
          },
        },
      },
    });

    return updatedComment;
  }

  async remove(id: string, user: UserPayload) {
    const comment = await this.findOne(id);

    // Extrai o ID do usuário corretamente
    const userId =
      typeof user === 'object' && 'id' in user
        ? user.id
        : user['sub'] || user['id'];

    // Verifica se o usuário é o autor, ADMIN ou MODERATOR
    const canDelete =
      comment.userId === userId ||
      user.role === 'ADMIN' ||
      user.role === 'MODERATOR';

    if (!canDelete) {
      throw new ForbiddenException(
        'Você não tem permissão para excluir este comentário',
      );
    }

    // Verificar se tem respostas
    const replyCount = await this.prisma.comment.count({
      where: { parentId: id },
    });

    if (replyCount > 0) {
      // Se tiver respostas, apenas atualiza o conteúdo
      const updatedComment = await this.prisma.comment.update({
        where: { id },
        data: {
          content: '[Comentário removido pelo autor]',
          // Para manter o histórico, não desconectamos o usuário
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              name: true,
              avatar: true,
              role: true,
            },
          },
        },
      });

      return updatedComment;
    }

    // Se não tiver respostas, exclui permanentemente
    await this.prisma.comment.delete({
      where: { id },
    });

    return null;
  }

  async getUserComments(userId: string, paginationDto: CommentsPaginationDto) {
    const { page = 1, limit = 20, order = 'desc' } = paginationDto;
    const skip = (page - 1) * limit;

    const [comments, total] = await Promise.all([
      this.prisma.comment.findMany({
        where: { userId },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              name: true,
              avatar: true,
              role: true,
            },
          },
          post: {
            select: {
              id: true,
              title: true,
              image: true,
            },
          },
        },
        orderBy: {
          createdAt: order,
        },
        skip,
        take: limit,
      }),
      this.prisma.comment.count({ where: { userId } }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      comments,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  // Método auxiliar para buscar respostas
  async getCommentReplies(commentId: string) {
    return this.prisma.comment.findMany({
      where: { parentId: commentId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            name: true,
            avatar: true,
            role: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });
  }
}
