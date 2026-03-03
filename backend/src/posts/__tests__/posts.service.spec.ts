import { Test, TestingModule } from '@nestjs/testing';
import { PostsService } from '../posts.service';
import { PrismaService } from 'prisma/prisma.service';
import {
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { CreatePostDto } from '../dto/create-post.dto';
import { UpdatePostDto } from '../dto/update-post.dto';
import { QueryPostsDto, SortOption } from '../dto/query-posts.dto';
import { UserRole } from '@prisma/client';

// Mock do PrismaService
const mockPrismaService = {
  post: {
    create: jest.fn(),
    findUnique: jest.fn(),
    findMany: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  },
};

describe('PostsService', () => {
  let postsService: PostsService;
  let prismaService: PrismaService;

  // Dados de mock
  const mockUserId = 'user-123';
  const mockAdminId = 'admin-123';
  const mockPostId = 'post-123';

  const mockPost = {
    id: mockPostId,
    title: 'Test Post',
    content: 'Test Content',
    published: true,
    expiredAt: null,
    authorId: mockUserId,
    createdAt: new Date('2024-01-15T10:30:00.000Z'),
    updatedAt: new Date('2024-01-15T10:30:00.000Z'),
    author: {
      id: mockUserId,
      username: 'testuser',
      name: 'Test User',
      avatar: null,
    },
    _count: {
      likes: 10,
      comments: 5,
    },
  };

  const mockPosts = [
    { ...mockPost, id: 'post-1', _count: { likes: 5, comments: 2 } },
    { ...mockPost, id: 'post-2', _count: { likes: 15, comments: 3 } },
    { ...mockPost, id: 'post-3', _count: { likes: 8, comments: 1 } },
    { ...mockPost, id: 'post-4', _count: { likes: 15, comments: 4 } }, // Mesmo número de likes que post-2
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PostsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    postsService = module.get<PostsService>(PostsService);
    prismaService = module.get<PrismaService>(PrismaService);

    // Resetar todos os mocks antes de cada teste
    jest.clearAllMocks();
  });

  describe('create', () => {
    const createPostDto: CreatePostDto = {
      title: 'New Post',
      content: 'New Content',
      expiredAt: '2024-12-31T23:59:59Z',
    };

    it('should create a post successfully', async () => {
      mockPrismaService.post.create.mockResolvedValue(mockPost);

      const result = await postsService.create(mockUserId, createPostDto);

      expect(prismaService.post.create).toHaveBeenCalledWith({
        data: {
          title: 'New Post',
          content: 'New Content',
          authorId: mockUserId,
          expiredAt: new Date('2024-12-31T23:59:59Z'),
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

      expect(result).toEqual(mockPost);
    });

    it('should create a post without expiration date', async () => {
      const dtoWithoutExpiration: CreatePostDto = {
        title: 'New Post',
        content: 'New Content',
      };

      mockPrismaService.post.create.mockResolvedValue(mockPost);

      await postsService.create(mockUserId, dtoWithoutExpiration);

      expect(prismaService.post.create).toHaveBeenCalledWith({
        data: {
          title: 'New Post',
          content: 'New Content',
          authorId: mockUserId,
          expiredAt: null,
        },
        include: expect.any(Object),
      });
    });

    it('should create a post with null expiration date', async () => {
      const dtoWithNullExpiration: CreatePostDto = {
        title: 'New Post',
        content: 'New Content',
        expiredAt: null,
      };

      mockPrismaService.post.create.mockResolvedValue(mockPost);

      await postsService.create(mockUserId, dtoWithNullExpiration);

      expect(prismaService.post.create).toHaveBeenCalledWith({
        data: {
          title: 'New Post',
          content: 'New Content',
          authorId: mockUserId,
          expiredAt: null,
        },
        include: expect.any(Object),
      });
    });
  });

  describe('findAll', () => {
    beforeEach(() => {
      mockPrismaService.post.findMany.mockResolvedValue(mockPosts);
    });

    it('should return paginated posts with default values', async () => {
      const queryDto: QueryPostsDto = {};

      const result = await postsService.findAll(queryDto);

      // Verificar filtro básico
      expect(prismaService.post.findMany).toHaveBeenCalledWith({
        where: {
          published: true,
          OR: [{ expiredAt: null }, { expiredAt: { gt: expect.any(Date) } }],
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

      // Verificar paginação padrão (page=1, limit=10)
      expect(result.data.length).toBeLessThanOrEqual(10);
      expect(result.meta.page).toBe(1);
      expect(result.meta.limit).toBe(10);
      expect(result.meta.total).toBe(mockPosts.length);
    });

    it('should filter posts by days', async () => {
      const queryDto: QueryPostsDto = { days: 7 };

      await postsService.findAll(queryDto);

      expect(prismaService.post.findMany).toHaveBeenCalledWith({
        where: {
          published: true,
          OR: [{ expiredAt: null }, { expiredAt: { gt: expect.any(Date) } }],
          createdAt: { gte: expect.any(Date) },
        },
        include: expect.any(Object),
      });
    });

    it('should sort posts by popularity (likes)', async () => {
      const queryDto: QueryPostsDto = { sort: SortOption.POPULAR };

      const result = await postsService.findAll(queryDto);

      // Verificar ordenação: posts com mais likes primeiro
      // mockPosts[1] e mockPosts[3] têm 15 likes (mais altos)
      // mockPosts[2] tem 8 likes
      // mockPosts[0] tem 5 likes (mais baixo)

      // Post com mais likes deve vir primeiro
      const likesCounts = result.data.map((post) => post._count.likes);

      // Verificar se está em ordem decrescente
      for (let i = 0; i < likesCounts.length - 1; i++) {
        expect(likesCounts[i]).toBeGreaterThanOrEqual(likesCounts[i + 1]);
      }

      // Em caso de empate (15 likes), verificar ordenação por data
      const postsWith15Likes = result.data.filter(
        (post) => post._count.likes === 15,
      );
      if (postsWith15Likes.length > 1) {
        // O mais recente deve vir primeiro
        const dates = postsWith15Likes.map((post) =>
          new Date(post.createdAt).getTime(),
        );
        expect(dates[0]).toBeGreaterThanOrEqual(dates[1]);
      }
    });

    it('should sort posts by recent (default)', async () => {
      const queryDto: QueryPostsDto = { sort: SortOption.RECENT };

      const result = await postsService.findAll(queryDto);

      // Verificar ordenação por data (mais recente primeiro)
      const dates = result.data.map((post) =>
        new Date(post.createdAt).getTime(),
      );

      for (let i = 0; i < dates.length - 1; i++) {
        expect(dates[i]).toBeGreaterThanOrEqual(dates[i + 1]);
      }
    });

    it('should apply pagination correctly', async () => {
      const queryDto: QueryPostsDto = { page: 2, limit: 2 };

      const result = await postsService.findAll(queryDto);

      expect(result.meta.page).toBe(2);
      expect(result.meta.limit).toBe(2);
      expect(result.meta.totalPages).toBe(Math.ceil(mockPosts.length / 2));

      // Página 2 com limite 2 deve mostrar posts 3 e 4 (índices 2 e 3)
      expect(result.data.length).toBe(2);
    });

    it('should handle empty result', async () => {
      mockPrismaService.post.findMany.mockResolvedValue([]);

      const queryDto: QueryPostsDto = {};
      const result = await postsService.findAll(queryDto);

      expect(result.data).toEqual([]);
      expect(result.meta.total).toBe(0);
      expect(result.meta.totalPages).toBe(0);
    });
  });

  describe('findOne', () => {
    it('should return a post by id', async () => {
      mockPrismaService.post.findUnique.mockResolvedValue(mockPost);

      const result = await postsService.findOne(mockPostId);

      expect(prismaService.post.findUnique).toHaveBeenCalledWith({
        where: { id: mockPostId },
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

      expect(result).toEqual(mockPost);
    });

    it('should throw NotFoundException if post does not exist', async () => {
      mockPrismaService.post.findUnique.mockResolvedValue(null);

      await expect(postsService.findOne('non-existent-id')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException if post is expired', async () => {
      const expiredPost = {
        ...mockPost,
        expiredAt: new Date('2020-01-01T00:00:00.000Z'), // Data no passado
      };

      mockPrismaService.post.findUnique.mockResolvedValue(expiredPost);

      await expect(postsService.findOne(mockPostId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should return post if expiredAt is null', async () => {
      const postWithoutExpiration = {
        ...mockPost,
        expiredAt: null,
      };

      mockPrismaService.post.findUnique.mockResolvedValue(
        postWithoutExpiration,
      );

      const result = await postsService.findOne(mockPostId);

      expect(result).toEqual(postWithoutExpiration);
    });

    it('should return post if expiredAt is in the future', async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 1); // Amanhã

      const postWithFutureExpiration = {
        ...mockPost,
        expiredAt: futureDate,
      };

      mockPrismaService.post.findUnique.mockResolvedValue(
        postWithFutureExpiration,
      );

      const result = await postsService.findOne(mockPostId);

      expect(result).toEqual(postWithFutureExpiration);
    });
  });

  describe('update', () => {
    const updatePostDto: UpdatePostDto = {
      title: 'Updated Title',
      content: 'Updated Content',
    };

    it('should update a post successfully (author)', async () => {
      mockPrismaService.post.findUnique.mockResolvedValue(mockPost);
      mockPrismaService.post.update.mockResolvedValue({
        ...mockPost,
        ...updatePostDto,
      });

      const result = await postsService.update(
        mockPostId,
        mockUserId,
        UserRole.USER,
        updatePostDto,
      );

      expect(prismaService.post.findUnique).toHaveBeenCalledWith({
        where: { id: mockPostId },
      });

      expect(prismaService.post.update).toHaveBeenCalledWith({
        where: { id: mockPostId },
        data: {
          title: 'Updated Title',
          content: 'Updated Content',
          expiredAt: undefined, // Não foi fornecido no DTO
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

      expect(result.title).toBe('Updated Title');
      expect(result.content).toBe('Updated Content');
    });

    it('should update a post successfully (admin)', async () => {
      mockPrismaService.post.findUnique.mockResolvedValue(mockPost);
      mockPrismaService.post.update.mockResolvedValue({
        ...mockPost,
        ...updatePostDto,
      });

      const result = await postsService.update(
        mockPostId,
        mockAdminId, // Diferente do autor
        UserRole.ADMIN,
        updatePostDto,
      );

      expect(prismaService.post.update).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('should throw NotFoundException if post does not exist', async () => {
      mockPrismaService.post.findUnique.mockResolvedValue(null);

      await expect(
        postsService.update(
          'non-existent-id',
          mockUserId,
          UserRole.USER,
          updatePostDto,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if user is not author nor admin', async () => {
      mockPrismaService.post.findUnique.mockResolvedValue(mockPost);

      await expect(
        postsService.update(
          mockPostId,
          'other-user-id', // Não é o autor
          UserRole.USER, // Não é admin
          updatePostDto,
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should update expiredAt with date string', async () => {
      const updateWithExpiration: UpdatePostDto = {
        title: 'Updated',
        content: 'Content',
        expiredAt: '2024-12-31T23:59:59Z',
      };

      mockPrismaService.post.findUnique.mockResolvedValue(mockPost);
      mockPrismaService.post.update.mockResolvedValue({
        ...mockPost,
        ...updateWithExpiration,
      });

      await postsService.update(
        mockPostId,
        mockUserId,
        UserRole.USER,
        updateWithExpiration,
      );

      expect(prismaService.post.update).toHaveBeenCalledWith({
        where: { id: mockPostId },
        data: {
          title: 'Updated',
          content: 'Content',
          expiredAt: new Date('2024-12-31T23:59:59Z'),
        },
        include: expect.any(Object),
      });
    });

    it('should update expiredAt to null', async () => {
      const updateWithNullExpiration: UpdatePostDto = {
        title: 'Updated',
        content: 'Content',
        expiredAt: null,
      };

      mockPrismaService.post.findUnique.mockResolvedValue(mockPost);
      mockPrismaService.post.update.mockResolvedValue({
        ...mockPost,
        ...updateWithNullExpiration,
      });

      await postsService.update(
        mockPostId,
        mockUserId,
        UserRole.USER,
        updateWithNullExpiration,
      );

      expect(prismaService.post.update).toHaveBeenCalledWith({
        where: { id: mockPostId },
        data: {
          title: 'Updated',
          content: 'Content',
          expiredAt: null,
        },
        include: expect.any(Object),
      });
    });

    it('should not update expiredAt if undefined', async () => {
      const updateWithoutExpiration: UpdatePostDto = {
        title: 'Updated',
        content: 'Content',
        // expiredAt não está definido
      };

      mockPrismaService.post.findUnique.mockResolvedValue(mockPost);
      mockPrismaService.post.update.mockResolvedValue({
        ...mockPost,
        ...updateWithoutExpiration,
      });

      await postsService.update(
        mockPostId,
        mockUserId,
        UserRole.USER,
        updateWithoutExpiration,
      );

      expect(prismaService.post.update).toHaveBeenCalledWith({
        where: { id: mockPostId },
        data: {
          title: 'Updated',
          content: 'Content',
          expiredAt: undefined, // Não altera o valor existente
        },
        include: expect.any(Object),
      });
    });
  });

  describe('remove', () => {
    it('should delete a post successfully (author)', async () => {
      mockPrismaService.post.findUnique.mockResolvedValue(mockPost);
      mockPrismaService.post.delete.mockResolvedValue(mockPost);

      const result = await postsService.remove(
        mockPostId,
        mockUserId,
        UserRole.USER,
      );

      expect(prismaService.post.findUnique).toHaveBeenCalledWith({
        where: { id: mockPostId },
      });

      expect(prismaService.post.delete).toHaveBeenCalledWith({
        where: { id: mockPostId },
      });

      expect(result).toEqual({ message: 'Post deletado com sucesso' });
    });

    it('should delete a post successfully (admin)', async () => {
      mockPrismaService.post.findUnique.mockResolvedValue(mockPost);
      mockPrismaService.post.delete.mockResolvedValue(mockPost);

      const result = await postsService.remove(
        mockPostId,
        mockAdminId,
        UserRole.ADMIN,
      );

      expect(prismaService.post.delete).toHaveBeenCalled();
      expect(result.message).toBe('Post deletado com sucesso');
    });

    it('should throw NotFoundException if post does not exist', async () => {
      mockPrismaService.post.findUnique.mockResolvedValue(null);

      await expect(
        postsService.remove('non-existent-id', mockUserId, UserRole.USER),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if user is not author nor admin', async () => {
      mockPrismaService.post.findUnique.mockResolvedValue(mockPost);

      await expect(
        postsService.remove(mockPostId, 'other-user-id', UserRole.USER),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('markExpiredPosts', () => {
    it('should mark expired posts as unpublished', async () => {
      const mockResult = { count: 5 };
      mockPrismaService.post.updateMany.mockResolvedValue(mockResult);

      const result = await postsService.markExpiredPosts();

      expect(prismaService.post.updateMany).toHaveBeenCalledWith({
        where: {
          expiredAt: {
            lte: expect.any(Date),
          },
          published: true,
        },
        data: {
          published: false,
        },
      });

      expect(result).toEqual({
        message: '5 post(s) expirado(s) foram marcados como não publicados',
        count: 5,
      });
    });

    it('should handle zero expired posts', async () => {
      const mockResult = { count: 0 };
      mockPrismaService.post.updateMany.mockResolvedValue(mockResult);

      const result = await postsService.markExpiredPosts();

      expect(result).toEqual({
        message: '0 post(s) expirado(s) foram marcados como não publicados',
        count: 0,
      });
    });
  });

  describe('getExpiredPostsCount', () => {
    it('should return count of expired posts still published', async () => {
      const expectedCount = 3;
      mockPrismaService.post.count.mockResolvedValue(expectedCount);

      const result = await postsService.getExpiredPostsCount();

      expect(prismaService.post.count).toHaveBeenCalledWith({
        where: {
          expiredAt: {
            lte: expect.any(Date),
          },
          published: true,
        },
      });

      expect(result).toBe(expectedCount);
    });

    it('should return zero if no expired posts', async () => {
      mockPrismaService.post.count.mockResolvedValue(0);

      const result = await postsService.getExpiredPostsCount();

      expect(result).toBe(0);
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      mockPrismaService.post.findMany.mockRejectedValue(
        new Error('Database connection failed'),
      );

      const queryDto: QueryPostsDto = {};

      await expect(postsService.findAll(queryDto)).rejects.toThrow(
        'Database connection failed',
      );
    });

    it('should handle invalid date in expiredAt during creation', async () => {
      const createPostDto: CreatePostDto = {
        title: 'Test',
        content: 'Content',
        expiredAt: 'invalid-date-string',
      };

      mockPrismaService.post.create.mockRejectedValue(
        new Error('Invalid date format'),
      );

      await expect(
        postsService.create(mockUserId, createPostDto),
      ).rejects.toThrow('Invalid date format');
    });

    it('should handle concurrent updates', async () => {
      // Simular que o post existe
      mockPrismaService.post.findUnique.mockResolvedValue(mockPost);

      // Primeira chamada ao update bem-sucedida
      mockPrismaService.post.update.mockResolvedValueOnce({
        ...mockPost,
        title: 'First Update',
      });

      // Segunda chamada também bem-sucedida (concorrência)
      mockPrismaService.post.update.mockResolvedValueOnce({
        ...mockPost,
        title: 'Second Update',
      });

      const updateDto: UpdatePostDto = { title: 'Updated' };

      // Primeira atualização
      const result1 = await postsService.update(
        mockPostId,
        mockUserId,
        UserRole.USER,
        updateDto,
      );

      // Segunda atualização
      const result2 = await postsService.update(
        mockPostId,
        mockUserId,
        UserRole.USER,
        updateDto,
      );

      expect(result1.title).toBe('First Update');
      expect(result2.title).toBe('Second Update');
    });

    it('should handle posts with same like counts correctly in sorting', async () => {
      const postsWithSameLikes = [
        {
          ...mockPost,
          id: 'post-a',
          _count: { likes: 10, comments: 2 },
          createdAt: new Date('2024-01-10T10:00:00.000Z'),
        },
        {
          ...mockPost,
          id: 'post-b',
          _count: { likes: 10, comments: 5 },
          createdAt: new Date('2024-01-15T10:00:00.000Z'), // Mais recente
        },
      ];

      mockPrismaService.post.findMany.mockResolvedValue(postsWithSameLikes);

      const queryDto: QueryPostsDto = { sort: SortOption.POPULAR };
      const result = await postsService.findAll(queryDto);

      // Ambos têm 10 likes, mas post-b é mais recente
      // Deve vir primeiro (ordenação por data decrescente no empate)
      expect(result.data[0].id).toBe('post-b'); // Mais recente
      expect(result.data[1].id).toBe('post-a'); // Mais antigo
    });
  });
});
