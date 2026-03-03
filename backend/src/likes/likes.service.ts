// src/likes/likes.service.ts
import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'prisma/prisma.service';

@Injectable()
export class LikesService {
  constructor(private prisma: PrismaService) {}

  async likePostWithRetry(userId: string, postId: string, maxRetries = 3) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await this.likePost(userId, postId);
      } catch (error) {
        if (error.code === 'P2034' && attempt < maxRetries) {
          // Deadlock detected, retry
          await new Promise((resolve) => setTimeout(resolve, 100 * attempt));
          continue;
        }
        throw error;
      }
    }
  }

  async likePost(userId: string, postId: string) {
    return await this.prisma.$transaction(async (tx) => {
      // Verificar se o post existe
      const post = await tx.post.findUnique({
        where: { id: postId },
        include: { author: true },
      });

      if (!post) {
        throw new NotFoundException('Post não encontrado');
      }

      // Verificar se o usuário já deu like (unique constraint cuidará disso)
      try {
        // Criar o like
        await tx.like.create({
          data: {
            userId,
            postId,
          },
        });
      } catch (error) {
        if (error.code === 'P2002') {
          throw new ConflictException('Você já curtiu este post');
        }
        throw error;
      }

      // Atualizar contador de likes do post
      const updatedPost = await tx.post.update({
        where: { id: postId },
        data: {
          likesCount: { increment: 1 },
        },
      });

      // Atualizar totalLikes do autor
      const updatedAuthor = await tx.user.update({
        where: { id: post.authorId },
        data: {
          totalLikes: { increment: 1 },
        },
      });

      return {
        liked: true,
        postLikesCount: updatedPost.likesCount,
        authorTotalLikes: updatedAuthor.totalLikes,
      };
    });
  }

  async unlikePost(userId: string, postId: string) {
    return await this.prisma.$transaction(async (tx) => {
      // Verificar se o post existe
      const post = await tx.post.findUnique({
        where: { id: postId },
        include: { author: true },
      });

      if (!post) {
        throw new NotFoundException('Post não encontrado');
      }

      // Verificar se o like existe
      const like = await tx.like.findUnique({
        where: {
          userId_postId: {
            userId,
            postId,
          },
        },
      });

      if (!like) {
        throw new NotFoundException('Like não encontrado');
      }

      // Remover o like
      await tx.like.delete({
        where: {
          userId_postId: {
            userId,
            postId,
          },
        },
      });

      // Atualizar contador de likes do post
      const updatedPost = await tx.post.update({
        where: { id: postId },
        data: {
          likesCount: { decrement: 1 },
        },
      });

      // Atualizar totalLikes do autor
      const updatedAuthor = await tx.user.update({
        where: { id: post.authorId },
        data: {
          totalLikes: { decrement: 1 },
        },
      });

      return {
        liked: false,
        postLikesCount: updatedPost.likesCount,
        authorTotalLikes: updatedAuthor.totalLikes,
      };
    });
  }

  async getUserLike(userId: string, postId: string) {
    const like = await this.prisma.like.findUnique({
      where: {
        userId_postId: {
          userId,
          postId,
        },
      },
    });

    return {
      liked: !!like,
    };
  }

  async getPostLikes(postId: string) {
    const likes = await this.prisma.like.findMany({
      where: { postId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            name: true,
            avatar: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return likes;
  }
}
