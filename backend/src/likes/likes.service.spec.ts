// src/likes/likes.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { LikesService } from './likes.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  ConflictException,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';

describe('LikesService', () => {
  let service: LikesService;
  let prisma: PrismaService;

  const mockUserId = 'user-123';
  const mockPostId = 'post-123';
  const mockAuthorId = 'author-123';

  const mockPost = {
    id: mockPostId,
    title: 'Test Post',
    content: 'Test Content',
    authorId: mockAuthorId,
    likesCount: 0,
    author: {
      id: mockAuthorId,
      totalLikes: 50,
    },
  };

  const mockLike = {
    id: 'like-123',
    userId: mockUserId,
    postId: mockPostId,
    createdAt: new Date(),
  };

  const mockUpdatedPost = {
    ...mockPost,
    likesCount: 1,
  };

  const mockUpdatedAuthor = {
    ...mockPost.author,
    totalLikes: 51,
  };

  const mockTransaction = {
    post: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    like: {
      create: jest.fn(),
      findUnique: jest.fn(),
      delete: jest.fn(),
    },
    user: {
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LikesService,
        {
          provide: PrismaService,
          useValue: {
            $transaction: jest
              .fn()
              .mockImplementation((callback) => callback(mockTransaction)),
            like: {
              findUnique: jest.fn(),
              findMany: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<LikesService>(LikesService);
    prisma = module.get<PrismaService>(PrismaService);

    // Reset mocks
    jest.clearAllMocks();
  });

  describe('likePost', () => {
    it('should successfully like a post and update counters', async () => {
      // Arrange
      mockTransaction.post.findUnique.mockResolvedValue(mockPost);
      mockTransaction.like.create.mockResolvedValue(mockLike);
      mockTransaction.post.update.mockResolvedValue(mockUpdatedPost);
      mockTransaction.user.update.mockResolvedValue(mockUpdatedAuthor);

      // Act
      const result = await service.likePost(mockUserId, mockPostId);

      // Assert
      expect(mockTransaction.post.findUnique).toHaveBeenCalledWith({
        where: { id: mockPostId },
        include: { author: true },
      });

      expect(mockTransaction.like.create).toHaveBeenCalledWith({
        data: {
          userId: mockUserId,
          postId: mockPostId,
        },
      });

      expect(mockTransaction.post.update).toHaveBeenCalledWith({
        where: { id: mockPostId },
        data: {
          likesCount: { increment: 1 },
        },
      });

      expect(mockTransaction.user.update).toHaveBeenCalledWith({
        where: { id: mockAuthorId },
        data: {
          totalLikes: { increment: 1 },
        },
      });

      expect(result).toEqual({
        liked: true,
        postLikesCount: 1,
        authorTotalLikes: 51,
      });
    });

    it('should throw NotFoundException when post does not exist', async () => {
      // Arrange
      mockTransaction.post.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.likePost(mockUserId, 'non-existent-post'),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.likePost(mockUserId, 'non-existent-post'),
      ).rejects.toThrow('Post não encontrado');

      expect(mockTransaction.like.create).not.toHaveBeenCalled();
      expect(mockTransaction.post.update).not.toHaveBeenCalled();
      expect(mockTransaction.user.update).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when user already liked the post', async () => {
      // Arrange
      mockTransaction.post.findUnique.mockResolvedValue(mockPost);
      const prismaError = {
        code: 'P2002',
        message: 'Unique constraint failed',
      };
      mockTransaction.like.create.mockRejectedValue(prismaError);

      // Act & Assert
      await expect(service.likePost(mockUserId, mockPostId)).rejects.toThrow(
        ConflictException,
      );
      await expect(service.likePost(mockUserId, mockPostId)).rejects.toThrow(
        'Você já curtiu este post',
      );

      expect(mockTransaction.post.update).not.toHaveBeenCalled();
      expect(mockTransaction.user.update).not.toHaveBeenCalled();
    });

    it('should rethrow other Prisma errors', async () => {
      // Arrange
      mockTransaction.post.findUnique.mockResolvedValue(mockPost);
      const prismaError = {
        code: 'P2003',
        message: 'Foreign key constraint failed',
      };
      mockTransaction.like.create.mockRejectedValue(prismaError);

      // Act & Assert
      await expect(service.likePost(mockUserId, mockPostId)).rejects.toEqual(
        prismaError,
      );
    });

    it('should handle transaction rollback on error', async () => {
      // Arrange
      mockTransaction.post.findUnique.mockResolvedValue(mockPost);
      mockTransaction.like.create.mockResolvedValue(mockLike);
      mockTransaction.post.update.mockRejectedValue(
        new Error('Database error'),
      );

      // Act & Assert
      await expect(service.likePost(mockUserId, mockPostId)).rejects.toThrow(
        'Database error',
      );

      // Verify that like.create was called but user.update was not
      expect(mockTransaction.like.create).toHaveBeenCalled();
      expect(mockTransaction.user.update).not.toHaveBeenCalled();
    });
  });

  describe('unlikePost', () => {
    it('should successfully unlike a post and update counters', async () => {
      // Arrange
      mockTransaction.post.findUnique.mockResolvedValue(mockPost);
      mockTransaction.like.findUnique.mockResolvedValue(mockLike);
      mockTransaction.like.delete.mockResolvedValue(mockLike);
      mockTransaction.post.update.mockResolvedValue(mockUpdatedPost);
      mockTransaction.user.update.mockResolvedValue(mockUpdatedAuthor);

      // Act
      const result = await service.unlikePost(mockUserId, mockPostId);

      // Assert
      expect(mockTransaction.post.findUnique).toHaveBeenCalledWith({
        where: { id: mockPostId },
        include: { author: true },
      });

      expect(mockTransaction.like.findUnique).toHaveBeenCalledWith({
        where: {
          userId_postId: {
            userId: mockUserId,
            postId: mockPostId,
          },
        },
      });

      expect(mockTransaction.like.delete).toHaveBeenCalledWith({
        where: {
          userId_postId: {
            userId: mockUserId,
            postId: mockPostId,
          },
        },
      });

      expect(mockTransaction.post.update).toHaveBeenCalledWith({
        where: { id: mockPostId },
        data: {
          likesCount: { decrement: 1 },
        },
      });

      expect(mockTransaction.user.update).toHaveBeenCalledWith({
        where: { id: mockAuthorId },
        data: {
          totalLikes: { decrement: 1 },
        },
      });

      expect(result).toEqual({
        liked: false,
        postLikesCount: 1,
        authorTotalLikes: 51,
      });
    });

    it('should throw NotFoundException when post does not exist for unlike', async () => {
      // Arrange
      mockTransaction.post.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.unlikePost(mockUserId, 'non-existent-post'),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.unlikePost(mockUserId, 'non-existent-post'),
      ).rejects.toThrow('Post não encontrado');

      expect(mockTransaction.like.findUnique).not.toHaveBeenCalled();
      expect(mockTransaction.like.delete).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when like does not exist', async () => {
      // Arrange
      mockTransaction.post.findUnique.mockResolvedValue(mockPost);
      mockTransaction.like.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(service.unlikePost(mockUserId, mockPostId)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.unlikePost(mockUserId, mockPostId)).rejects.toThrow(
        'Like não encontrado',
      );

      expect(mockTransaction.like.delete).not.toHaveBeenCalled();
      expect(mockTransaction.post.update).not.toHaveBeenCalled();
      expect(mockTransaction.user.update).not.toHaveBeenCalled();
    });

    it('should handle edge case with likesCount at 0', async () => {
      // Arrange
      const postWithNoLikes = {
        ...mockPost,
        likesCount: 0,
      };
      const authorWithMinLikes = {
        ...mockPost.author,
        totalLikes: 0,
      };

      mockTransaction.post.findUnique.mockResolvedValue(postWithNoLikes);
      mockTransaction.like.findUnique.mockResolvedValue(mockLike);
      mockTransaction.like.delete.mockResolvedValue(mockLike);
      mockTransaction.post.update.mockResolvedValue({
        ...postWithNoLikes,
        likesCount: 0, // Não vai abaixo de 0
      });
      mockTransaction.user.update.mockResolvedValue({
        ...authorWithMinLikes,
        totalLikes: 0,
      });

      // Act
      const result = await service.unlikePost(mockUserId, mockPostId);

      // Assert
      expect(result.postLikesCount).toBe(0);
      expect(result.authorTotalLikes).toBe(0);
    });
  });

  describe('getUserLike', () => {
    it('should return liked: true when like exists', async () => {
      // Arrange
      jest.spyOn(prisma.like, 'findUnique').mockResolvedValue(mockLike);

      // Act
      const result = await service.getUserLike(mockUserId, mockPostId);

      // Assert
      expect(prisma.like.findUnique).toHaveBeenCalledWith({
        where: {
          userId_postId: {
            userId: mockUserId,
            postId: mockPostId,
          },
        },
      });
      expect(result).toEqual({ liked: true });
    });

    it('should return liked: false when like does not exist', async () => {
      // Arrange
      jest.spyOn(prisma.like, 'findUnique').mockResolvedValue(null);

      // Act
      const result = await service.getUserLike(mockUserId, mockPostId);

      // Assert
      expect(result).toEqual({ liked: false });
    });

    it('should handle null userId or postId', async () => {
      // Arrange
      jest.spyOn(prisma.like, 'findUnique').mockResolvedValue(null);

      // Act & Assert
      await expect(service.getUserLike(null, mockPostId)).resolves.toEqual({
        liked: false,
      });
      await expect(service.getUserLike(mockUserId, null)).resolves.toEqual({
        liked: false,
      });
      await expect(service.getUserLike(null, null)).resolves.toEqual({
        liked: false,
      });
    });
  });

  describe('getPostLikes', () => {
    const mockLikes = [
      {
        ...mockLike,
        user: {
          id: mockUserId,
          username: 'testuser',
          name: 'Test User',
          avatar: 'avatar.jpg',
        },
      },
      {
        ...mockLike,
        id: 'like-456',
        userId: 'user-456',
        user: {
          id: 'user-456',
          username: 'anotheruser',
          name: 'Another User',
          avatar: 'avatar2.jpg',
        },
      },
    ];

    it('should return list of likes for a post', async () => {
      // Arrange
      jest.spyOn(prisma.like, 'findMany').mockResolvedValue(mockLikes);

      // Act
      const result = await service.getPostLikes(mockPostId);

      // Assert
      expect(prisma.like.findMany).toHaveBeenCalledWith({
        where: { postId: mockPostId },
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
      expect(result).toEqual(mockLikes);
      expect(result.length).toBe(2);
    });

    it('should return empty array when post has no likes', async () => {
      // Arrange
      jest.spyOn(prisma.like, 'findMany').mockResolvedValue([]);

      // Act
      const result = await service.getPostLikes(mockPostId);

      // Assert
      expect(result).toEqual([]);
    });

    it('should handle non-existent post ID', async () => {
      // Arrange
      jest.spyOn(prisma.like, 'findMany').mockResolvedValue([]);

      // Act
      const result = await service.getPostLikes('non-existent-id');

      // Assert
      expect(result).toEqual([]);
    });
  });

  describe('Concurrency and transaction tests', () => {
    it('should use transaction for likePost operation', async () => {
      // Arrange
      mockTransaction.post.findUnique.mockResolvedValue(mockPost);
      mockTransaction.like.create.mockResolvedValue(mockLike);
      mockTransaction.post.update.mockResolvedValue(mockUpdatedPost);
      mockTransaction.user.update.mockResolvedValue(mockUpdatedAuthor);

      // Act
      await service.likePost(mockUserId, mockPostId);

      // Assert
      expect(prisma.$transaction).toHaveBeenCalled();
      expect(typeof prisma.$transaction).toBe('function');
    });

    it('should use transaction for unlikePost operation', async () => {
      // Arrange
      mockTransaction.post.findUnique.mockResolvedValue(mockPost);
      mockTransaction.like.findUnique.mockResolvedValue(mockLike);
      mockTransaction.like.delete.mockResolvedValue(mockLike);
      mockTransaction.post.update.mockResolvedValue(mockUpdatedPost);
      mockTransaction.user.update.mockResolvedValue(mockUpdatedAuthor);

      // Act
      await service.unlikePost(mockUserId, mockPostId);

      // Assert
      expect(prisma.$transaction).toHaveBeenCalled();
    });

    it('should handle transaction errors gracefully', async () => {
      // Arrange
      const transactionError = new Error('Transaction failed');
      jest.spyOn(prisma, '$transaction').mockRejectedValue(transactionError);

      // Act & Assert
      await expect(service.likePost(mockUserId, mockPostId)).rejects.toThrow(
        'Transaction failed',
      );
    });
  });

  describe('Edge cases', () => {
    it('should handle expired posts', async () => {
      // Arrange
      const expiredPost = {
        ...mockPost,
        expiredAt: new Date(Date.now() - 1000 * 60 * 60 * 24), // Yesterday
      };
      mockTransaction.post.findUnique.mockResolvedValue(expiredPost);
      mockTransaction.like.create.mockResolvedValue(mockLike);
      mockTransaction.post.update.mockResolvedValue({
        ...expiredPost,
        likesCount: 1,
      });
      mockTransaction.user.update.mockResolvedValue(mockUpdatedAuthor);

      // Act
      const result = await service.likePost(mockUserId, mockPostId);

      // Assert
      expect(result.liked).toBe(true);
      // O sistema permite curtir posts expirados - ajuste conforme sua regra de negócio
    });

    it('should handle unpublished posts', async () => {
      // Arrange
      const unpublishedPost = {
        ...mockPost,
        published: false,
      };
      mockTransaction.post.findUnique.mockResolvedValue(unpublishedPost);
      mockTransaction.like.create.mockResolvedValue(mockLike);
      mockTransaction.post.update.mockResolvedValue({
        ...unpublishedPost,
        likesCount: 1,
      });
      mockTransaction.user.update.mockResolvedValue(mockUpdatedAuthor);

      // Act
      const result = await service.likePost(mockUserId, mockPostId);

      // Assert
      expect(result.liked).toBe(true);
      // O sistema permite curtir posts não publicados - ajuste conforme sua regra de negócio
    });
  });
});
