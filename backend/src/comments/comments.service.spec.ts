import { Test, TestingModule } from '@nestjs/testing';
import { CommentsService } from './comments.service';
import {
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'prisma/prisma.service';

// Mock do PrismaService
const mockPrismaService = {
  post: {
    findUnique: jest.fn(),
  },
  comment: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  },
  $transaction: jest.fn(),
};

// Mock data - CORRIGIDO para match com interfaces
const mockUserPayload = {
  sub: 'user-123', // ⬅️ MUDOU de 'id' para 'sub'
  email: 'john@doe.com',
  username: 'john_doe',
  role: 'USER' as const,
};

const mockPost = {
  id: 'post-123',
  title: 'Test Post',
  content: 'Content',
  published: true,
  authorId: 'user-123',
};

const mockComment = {
  id: 'comment-123',
  content: 'Test comment',
  userId: 'user-123',
  postId: 'post-123',
  parentId: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  user: {
    id: 'user-123',
    username: 'john_doe',
    name: 'John Doe',
    avatar: 'avatar.jpg',
    role: 'USER' as const,
  },
  post: { id: 'post-123', title: 'Test Post' },
};

const mockCommentWithParent = {
  ...mockComment,
  parentId: 'parent-123',
};

const mockAdminUser = {
  sub: 'admin-123', // ⬅️ MUDOU de 'id' para 'sub'
  email: 'admin@test.com',
  username: 'admin',
  role: 'ADMIN' as const,
};

const mockModeratorUser = {
  sub: 'mod-123', // ⬅️ MUDOU de 'id' para 'sub'
  email: 'mod@test.com',
  username: 'moderator',
  role: 'MODERATOR' as const,
};

describe('CommentsService', () => {
  let service: CommentsService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommentsService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<CommentsService>(CommentsService);
    prisma = module.get<PrismaService>(PrismaService);

    // Reset mocks
    jest.clearAllMocks();
  });

  describe('create', () => {
    // CORRIGIDO: parentId como undefined em vez de null
    const createCommentDto = {
      content: 'New comment',
      parentId: undefined, // ⬅️ MUDOU de null para undefined
    };

    const createReplyDto = {
      content: 'Reply comment',
      parentId: 'parent-123', // ⬅️ string em vez de null
    };

    it('should successfully create a comment', async () => {
      // Arrange
      const postId = 'post-123';
      const userId = 'user-123';

      mockPrismaService.post.findUnique.mockResolvedValue(mockPost);
      mockPrismaService.comment.findFirst.mockResolvedValue(null);
      mockPrismaService.comment.create.mockResolvedValue({
        ...mockComment,
        ...createCommentDto,
      });

      // Act
      const result = await service.create(postId, createCommentDto, userId);

      // Assert
      expect(prisma.post.findUnique).toHaveBeenCalledWith({
        where: { id: postId },
      });
      expect(prisma.comment.create).toHaveBeenCalledWith({
        data: {
          content: createCommentDto.content,
          userId,
          postId,
          // parentId não é incluído quando é undefined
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
          post: {
            select: {
              id: true,
              title: true,
            },
          },
        },
      });
      expect(result).toEqual(
        expect.objectContaining({
          content: 'New comment',
          userId: 'user-123',
        }),
      );
    });

    it('should throw NotFoundException when post does not exist', async () => {
      // Arrange
      mockPrismaService.post.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.create('non-existent-post', createCommentDto, 'user-123'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when post is not published', async () => {
      // Arrange
      const unpublishedPost = { ...mockPost, published: false };
      mockPrismaService.post.findUnique.mockResolvedValue(unpublishedPost);

      // Act & Assert
      await expect(
        service.create('post-123', createCommentDto, 'user-123'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should create a reply to a comment', async () => {
      // Arrange
      const parentComment = { ...mockComment, id: 'parent-123' };

      mockPrismaService.post.findUnique.mockResolvedValue(mockPost);
      mockPrismaService.comment.findFirst.mockResolvedValue(parentComment);
      mockPrismaService.comment.findUnique.mockResolvedValue({
        parentId: null,
      });
      mockPrismaService.comment.create.mockResolvedValue({
        ...mockCommentWithParent,
        ...createReplyDto,
      });

      // Act
      const result = await service.create(
        'post-123',
        createReplyDto,
        'user-123',
      );

      // Assert
      expect(prisma.comment.findFirst).toHaveBeenCalledWith({
        where: {
          id: 'parent-123',
          postId: 'post-123',
        },
      });
      expect(result.parentId).toBe('parent-123');
    });

    it('should throw NotFoundException when parent comment does not exist', async () => {
      // Arrange
      mockPrismaService.post.findUnique.mockResolvedValue(mockPost);
      mockPrismaService.comment.findFirst.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.create('post-123', createReplyDto, 'user-123'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when trying to reply to a reply', async () => {
      // Arrange
      const parentComment = {
        ...mockComment,
        id: 'parent-123',
        parentId: 'grandparent-123',
      };

      mockPrismaService.post.findUnique.mockResolvedValue(mockPost);
      mockPrismaService.comment.findFirst.mockResolvedValue(parentComment);
      mockPrismaService.comment.findUnique.mockResolvedValue({
        parentId: 'grandparent-123',
      });

      // Act & Assert
      await expect(
        service.create('post-123', createReplyDto, 'user-123'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('findAllByPost', () => {
    // CORRIGIDO: order como 'desc' literal em vez de string
    const paginationDto = { page: 1, limit: 20, order: 'desc' as const };
    const mockReplies = [
      { ...mockComment, id: 'reply-1', parentId: 'comment-123' },
      { ...mockComment, id: 'reply-2', parentId: 'comment-123' },
    ];

    it('should return comments with pagination', async () => {
      // Arrange
      mockPrismaService.post.findUnique.mockResolvedValue({
        id: 'post-123',
        published: true,
      });
      mockPrismaService.comment.findMany.mockResolvedValue([mockComment]);
      mockPrismaService.comment.count.mockResolvedValue(1);

      // Mock para buscar replies
      mockPrismaService.comment.findMany
        .mockResolvedValueOnce([mockComment]) // Primeira chamada para comentários principais
        .mockResolvedValueOnce(mockReplies); // Segunda chamada para replies

      // Act
      const result = await service.findAllByPost('post-123', paginationDto);

      // Assert
      expect(result).toHaveProperty('comments');
      expect(result).toHaveProperty('pagination');
      expect(result.pagination).toEqual({
        page: 1,
        limit: 20,
        total: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      });
      expect(result.comments[0]).toHaveProperty('replies');
    });

    it('should throw NotFoundException when post does not exist', async () => {
      // Arrange
      mockPrismaService.post.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.findAllByPost('non-existent-post', paginationDto),
      ).rejects.toThrow(NotFoundException);
    });

    it('should handle empty comments list', async () => {
      // Arrange
      mockPrismaService.post.findUnique.mockResolvedValue(mockPost);
      mockPrismaService.comment.findMany.mockResolvedValue([]);
      mockPrismaService.comment.count.mockResolvedValue(0);

      // Act
      const result = await service.findAllByPost('post-123', paginationDto);

      // Assert
      expect(result.comments).toHaveLength(0);
      expect(result.pagination.total).toBe(0);
    });

    it('should respect pagination parameters', async () => {
      // Arrange
      mockPrismaService.post.findUnique.mockResolvedValue(mockPost);
      mockPrismaService.comment.findMany.mockResolvedValue([]);
      mockPrismaService.comment.count.mockResolvedValue(50);

      const customPagination = { page: 2, limit: 10, order: 'asc' as const };

      // Act
      await service.findAllByPost('post-123', customPagination);

      // Assert
      expect(prisma.comment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 10,
          take: 10,
          orderBy: { createdAt: 'asc' },
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should return a comment with replies', async () => {
      // Arrange
      const mockReplies = [
        { ...mockComment, id: 'reply-1', parentId: 'comment-123' },
      ];

      mockPrismaService.comment.findUnique.mockResolvedValue(mockComment);
      mockPrismaService.comment.findMany.mockResolvedValue(mockReplies);

      // Act
      const result = await service.findOne('comment-123');

      // Assert
      expect(prisma.comment.findUnique).toHaveBeenCalledWith({
        where: { id: 'comment-123' },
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
      expect(result).toHaveProperty('replies');
      expect(result.replies).toHaveLength(1);
    });

    it('should throw NotFoundException when comment does not exist', async () => {
      // Arrange
      mockPrismaService.comment.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(service.findOne('non-existent-comment')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    const updateCommentDto = { content: 'Updated content' };

    it('should update comment when user is the author', async () => {
      // Arrange
      const comment = { ...mockComment, userId: 'user-123' };
      const updatedComment = {
        ...comment,
        content: 'Updated content',
        updatedAt: new Date(),
      };

      mockPrismaService.comment.findUnique.mockResolvedValue(comment);
      mockPrismaService.comment.update.mockResolvedValue(updatedComment);

      // Act
      const result = await service.update(
        'comment-123',
        updateCommentDto,
        mockUserPayload, // ⬅️ Usando mockUserPayload corrigido
      );

      // Assert
      expect(prisma.comment.update).toHaveBeenCalledWith({
        where: { id: 'comment-123' },
        data: {
          content: 'Updated content',
          updatedAt: expect.any(Date),
        },
        include: expect.any(Object),
      });
      expect(result.content).toBe('Updated content');
    });

    it('should update comment when user is ADMIN', async () => {
      // Arrange
      const comment = { ...mockComment, userId: 'other-user' };
      mockPrismaService.comment.findUnique.mockResolvedValue(comment);
      mockPrismaService.comment.update.mockResolvedValue(comment);

      // Act & Assert
      await expect(
        service.update('comment-123', updateCommentDto, mockAdminUser),
      ).resolves.not.toThrow();
    });

    it('should update comment when user is MODERATOR', async () => {
      // Arrange
      const comment = { ...mockComment, userId: 'other-user' };
      mockPrismaService.comment.findUnique.mockResolvedValue(comment);
      mockPrismaService.comment.update.mockResolvedValue(comment);

      // Act & Assert
      await expect(
        service.update('comment-123', updateCommentDto, mockModeratorUser),
      ).resolves.not.toThrow();
    });

    it('should throw ForbiddenException when user is not authorized', async () => {
      // Arrange
      const comment = { ...mockComment, userId: 'other-user' };
      mockPrismaService.comment.findUnique.mockResolvedValue(comment);

      // Act & Assert
      await expect(
        service.update('comment-123', updateCommentDto, mockUserPayload),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should remove parentId from update data', async () => {
      // Arrange
      const updateDtoWithParentId = {
        content: 'Updated',
        parentId: 'new-parent',
      };
      mockPrismaService.comment.findUnique.mockResolvedValue(mockComment);
      mockPrismaService.comment.update.mockResolvedValue(mockComment);

      // Act
      await service.update(
        'comment-123',
        updateDtoWithParentId,
        mockUserPayload,
      );

      // Assert
      expect(prisma.comment.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.not.objectContaining({
            parentId: 'new-parent',
          }),
        }),
      );
    });
  });

  describe('remove', () => {
    it('should delete comment when user is author and no replies', async () => {
      // Arrange
      const comment = { ...mockComment, userId: 'user-123' };
      mockPrismaService.comment.findUnique.mockResolvedValue(comment);
      mockPrismaService.comment.count.mockResolvedValue(0);
      mockPrismaService.comment.delete.mockResolvedValue(comment);

      // Act
      const result = await service.remove('comment-123', mockUserPayload);

      // Assert
      expect(prisma.comment.delete).toHaveBeenCalled();
      expect(result).toBeNull();
    });

    it('should soft delete when comment has replies', async () => {
      // Arrange
      const comment = { ...mockComment, userId: 'user-123' };
      const softDeletedComment = {
        ...comment,
        content: '[Comentário removido pelo autor]',
      };

      mockPrismaService.comment.findUnique.mockResolvedValue(comment);
      mockPrismaService.comment.count.mockResolvedValue(2);
      mockPrismaService.comment.update.mockResolvedValue(softDeletedComment);

      // Act
      const result = await service.remove('comment-123', mockUserPayload);

      // Assert
      expect(prisma.comment.update).toHaveBeenCalledWith({
        where: { id: 'comment-123' },
        data: {
          content: '[Comentário removido pelo autor]',
        },
        include: expect.any(Object),
      });
      expect(result!.content).toBe('[Comentário removido pelo autor]');
    });

    it('should allow ADMIN to delete any comment', async () => {
      // Arrange
      const comment = { ...mockComment, userId: 'other-user' };
      mockPrismaService.comment.findUnique.mockResolvedValue(comment);
      mockPrismaService.comment.count.mockResolvedValue(0);
      mockPrismaService.comment.delete.mockResolvedValue(comment);

      // Act & Assert
      await expect(
        service.remove('comment-123', mockAdminUser),
      ).resolves.not.toThrow();
    });

    it('should allow MODERATOR to delete any comment', async () => {
      // Arrange
      const comment = { ...mockComment, userId: 'other-user' };
      mockPrismaService.comment.findUnique.mockResolvedValue(comment);
      mockPrismaService.comment.count.mockResolvedValue(0);
      mockPrismaService.comment.delete.mockResolvedValue(comment);

      // Act & Assert
      await expect(
        service.remove('comment-123', mockModeratorUser),
      ).resolves.not.toThrow();
    });

    it('should throw ForbiddenException when user is not authorized', async () => {
      // Arrange
      const comment = { ...mockComment, userId: 'other-user' };
      mockPrismaService.comment.findUnique.mockResolvedValue(comment);

      // Act & Assert
      await expect(
        service.remove('comment-123', mockUserPayload),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('getUserComments', () => {
    // CORRIGIDO: order como 'desc' literal
    const paginationDto = { page: 1, limit: 20, order: 'desc' as const };

    it('should return user comments with pagination', async () => {
      // Arrange
      const userComments = [mockComment, { ...mockComment, id: 'comment-456' }];
      mockPrismaService.comment.findMany.mockResolvedValue(userComments);
      mockPrismaService.comment.count.mockResolvedValue(10);

      // Act
      const result = await service.getUserComments('user-123', paginationDto);

      // Assert
      expect(result.comments).toHaveLength(2);
      expect(result.pagination.total).toBe(10);
      expect(result.pagination.totalPages).toBe(1);
      expect(prisma.comment.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-123' },
        include: expect.any(Object),
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 20,
      });
    });

    it('should handle empty user comments', async () => {
      // Arrange
      mockPrismaService.comment.findMany.mockResolvedValue([]);
      mockPrismaService.comment.count.mockResolvedValue(0);

      // Act
      const result = await service.getUserComments('user-123', paginationDto);

      // Assert
      expect(result.comments).toHaveLength(0);
      expect(result.pagination.total).toBe(0);
    });
  });

  describe('getCommentReplies', () => {
    it('should return comment replies', async () => {
      // Arrange
      const mockReplies = [
        { ...mockComment, id: 'reply-1', parentId: 'comment-123' },
        { ...mockComment, id: 'reply-2', parentId: 'comment-123' },
      ];
      mockPrismaService.comment.findMany.mockResolvedValue(mockReplies);

      // Act
      const result = await service.getCommentReplies('comment-123');

      // Assert
      expect(result).toHaveLength(2);
      expect(prisma.comment.findMany).toHaveBeenCalledWith({
        where: { parentId: 'comment-123' },
        include: expect.any(Object),
        orderBy: { createdAt: 'asc' },
      });
    });

    it('should return empty array when no replies', async () => {
      // Arrange
      mockPrismaService.comment.findMany.mockResolvedValue([]);

      // Act
      const result = await service.getCommentReplies('comment-123');

      // Assert
      expect(result).toHaveLength(0);
    });
  });
});
