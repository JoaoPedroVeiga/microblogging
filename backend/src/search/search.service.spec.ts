import { Test, TestingModule } from '@nestjs/testing';
import { SearchService } from './search.service';
import { PrismaService } from 'prisma/prisma.service';
import { SearchPostsDto } from './dto/request/search-posts.dto';
import { Post } from '@prisma/client';

describe('SearchService', () => {
  let service: SearchService;
  let prisma: PrismaService;

  // Mock data
  const mockUser = {
    id: 'user-123',
    username: 'johndoe',
    name: 'John Doe',
    avatar: 'avatar.jpg',
  };

  const mockPost: any = {
    id: 'post-123',
    title: 'NestJS Tutorial',
    content: 'Learn NestJS with this comprehensive tutorial',
    image: null,
    likesCount: 10,
    createdAt: new Date('2024-01-15T10:00:00Z'),
    author: mockUser,
    _count: {
      comments: 5,
    },
  };

  const mockPost2: any = {
    id: 'post-456',
    title: 'Advanced TypeScript',
    content: 'Deep dive into TypeScript features',
    image: 'typescript.jpg',
    likesCount: 25,
    createdAt: new Date('2024-01-14T09:00:00Z'),
    author: {
      id: 'user-456',
      username: 'typescriptguru',
      name: 'TypeScript Master',
      avatar: null,
    },
    _count: {
      comments: 12,
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SearchService,
        {
          provide: PrismaService,
          useValue: {
            post: {
              findMany: jest.fn(),
              count: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<SearchService>(SearchService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('searchPosts', () => {
    it('should search posts with default pagination', async () => {
      // Arrange
      const searchDto: SearchPostsDto = {
        query: 'nestjs',
      };

      jest.spyOn(prisma.post, 'findMany').mockResolvedValue([mockPost]);
      jest.spyOn(prisma.post, 'count').mockResolvedValue(1);

      // Act
      const result = await service.searchPosts(searchDto);

      // Assert
      expect(prisma.post.findMany).toHaveBeenCalledWith({
        where: {
          published: true,
          OR: [
            { title: { contains: 'nestjs', mode: 'insensitive' } },
            { content: { contains: 'nestjs', mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          title: true,
          content: true,
          image: true,
          likesCount: true,
          createdAt: true,
          author: {
            select: {
              id: true,
              username: true,
              name: true,
              avatar: true,
            },
          },
          _count: {
            select: { comments: true },
          },
        },
        orderBy: [{ createdAt: 'desc' }],
        take: 10,
        skip: 0,
      });

      expect(result.results).toHaveLength(1);
      expect(result.results[0].title).toBe('NestJS Tutorial');
      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
      expect(result.total).toBe(1);
      expect(result.totalPages).toBe(1);
      expect(result.hasNext).toBe(false);
      expect(result.hasPrev).toBe(false);
    });

    it('should search posts with custom pagination', async () => {
      // Arrange
      const searchDto: SearchPostsDto = {
        query: 'nestjs',
        page: 2,
        limit: 5,
      };

      jest.spyOn(prisma.post, 'findMany').mockResolvedValue([]);
      jest.spyOn(prisma.post, 'count').mockResolvedValue(15);

      // Act
      const result = await service.searchPosts(searchDto);

      // Assert
      expect(prisma.post.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          take: 5,
          skip: 5, // (page-1) * limit = (2-1)*5 = 5
        }),
      );

      expect(result.page).toBe(2);
      expect(result.limit).toBe(5);
      expect(result.total).toBe(15);
      expect(result.totalPages).toBe(3); // 15/5 = 3
      expect(result.hasNext).toBe(true);
      expect(result.hasPrev).toBe(true);
    });

    it('should return empty results when no posts found', async () => {
      // Arrange
      const searchDto: SearchPostsDto = {
        query: 'nonexistent',
      };

      jest.spyOn(prisma.post, 'findMany').mockResolvedValue([]);
      jest.spyOn(prisma.post, 'count').mockResolvedValue(0);

      // Act
      const result = await service.searchPosts(searchDto);

      // Assert
      expect(result.results).toHaveLength(0);
      expect(result.total).toBe(0);
      expect(result.totalPages).toBe(0);
    });

    it('should search in both title and content', async () => {
      // Arrange
      const searchDto: SearchPostsDto = {
        query: 'tutorial',
      };

      jest.spyOn(prisma.post, 'findMany').mockResolvedValue([mockPost]);
      jest.spyOn(prisma.post, 'count').mockResolvedValue(1);

      // Act
      await service.searchPosts(searchDto);

      // Assert
      expect(prisma.post.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            published: true,
            OR: [
              { title: { contains: 'tutorial', mode: 'insensitive' } },
              { content: { contains: 'tutorial', mode: 'insensitive' } },
            ],
          },
        }),
      );
    });

    it('should handle multiple results correctly', async () => {
      // Arrange
      const searchDto: SearchPostsDto = {
        query: 'typescript',
      };

      jest
        .spyOn(prisma.post, 'findMany')
        .mockResolvedValue([mockPost, mockPost2]);
      jest.spyOn(prisma.post, 'count').mockResolvedValue(2);

      // Act
      const result = await service.searchPosts(searchDto);

      // Assert
      expect(result.results).toHaveLength(2);
      expect(result.results[0].title).toBe('NestJS Tutorial');
      expect(result.results[1].title).toBe('Advanced TypeScript');
      expect(result.results[0].author.username).toBe('johndoe');
      expect(result.results[1].commentsCount).toBe(12);
    });

    it('should throw error when Prisma fails', async () => {
      // Arrange
      const searchDto: SearchPostsDto = {
        query: 'nestjs',
      };

      const error = new Error('Database connection failed');
      jest.spyOn(prisma.post, 'findMany').mockRejectedValue(error);

      // Act & Assert
      await expect(service.searchPosts(searchDto)).rejects.toThrow(
        'Database connection failed',
      );
    });
  });

  describe('extractExcerpt', () => {
    it('should return null for empty content', () => {
      const result = service['extractExcerpt']('', 'nestjs');
      expect(result).toBeNull();
    });

    it('should return beginning of content when term not found', () => {
      const content =
        'This is a long content about programming and software development.';
      const result = service['extractExcerpt'](content, 'nestjs', 30);

      // Teste flexível - verifica as propriedades, não o texto exato
      expect(result).toBeDefined();
      expect(result).toContain('...');
      expect(result?.startsWith('This is a long content about')).toBe(true);
      expect(result?.length).toBeLessThanOrEqual(33); // 30 + '...'

      // O resultado deve ser aproximadamente os primeiros 30 caracteres
      const expectedStart = content.substring(0, 30);
      expect(result?.substring(0, 30)).toBe(expectedStart);
    });

    it('should extract excerpt around found term', () => {
      const content =
        'This is a NestJS tutorial about building APIs with Node.js and TypeScript.';
      const result = service['extractExcerpt'](content, 'nestjs');

      expect(result).toContain('NestJS');
      expect(result).toMatch(/^.*NestJS.*$/);
    });

    it('should handle term at beginning of content', () => {
      const content =
        'NestJS is a framework for building efficient, scalable Node.js server-side applications.';
      const result = service['extractExcerpt'](content, 'nestjs');

      expect(result).toMatch(/^NestJS.*$/);
      expect(result).not.toMatch(/^\.\.\./);
    });

    it('should handle term at end of content', () => {
      const content =
        'This tutorial will teach you all about the amazing framework called NestJS';
      const result = service['extractExcerpt'](content, 'nestjs');

      expect(result).toMatch(/.*NestJS$/);
      expect(result).not.toMatch(/\.\.\.$/);
    });

    it('should respect custom length parameter', () => {
      const content = 'A'.repeat(200);
      const result = service['extractExcerpt'](content, 'notfound', 50);

      expect(result?.length).toBeLessThanOrEqual(53); // 50 + '...'
    });
  });

  describe('autocomplete', () => {
    it('should return empty array for short query (< 2 chars)', async () => {
      const result1 = await service.autocomplete('a', 5);
      const result2 = await service.autocomplete('', 5);
      const result3 = await service.autocomplete('  ', 5);

      expect(result1).toEqual([]);
      expect(result2).toEqual([]);
      expect(result3).toEqual([]);
    });

    it('should search posts by title for autocomplete', async () => {
      // Arrange
      const query = 'nest';
      const mockPosts = [
        { id: 'post-1', title: 'NestJS Fundamentals' },
        { id: 'post-2', title: 'Advanced NestJS Patterns' },
      ];

      jest.spyOn(prisma.post, 'findMany').mockResolvedValue(mockPosts as any);

      // Act
      const result = await service.autocomplete(query);

      // Assert
      expect(prisma.post.findMany).toHaveBeenCalledWith({
        where: {
          published: true,
          title: {
            contains: query,
            mode: 'insensitive',
          },
        },
        select: {
          id: true,
          title: true,
        },
        orderBy: {
          likesCount: 'desc',
        },
        take: 5,
      });

      expect(result).toHaveLength(2);
      expect(result[0].title).toBe('NestJS Fundamentals');
      expect(result[1].id).toBe('post-2');
    });

    it('should respect custom limit', async () => {
      // Arrange
      const query = 'typescript';
      const mockPosts = Array(3).fill({
        id: 'post',
        title: 'TypeScript Guide',
      });

      jest.spyOn(prisma.post, 'findMany').mockResolvedValue(mockPosts as any);

      // Act
      const result = await service.autocomplete(query, 3);

      // Assert
      expect(prisma.post.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          take: 3,
        }),
      );
      expect(result).toHaveLength(3);
    });

    it('should trim query', async () => {
      // Arrange
      const query = '  nestjs  ';
      jest.spyOn(prisma.post, 'findMany').mockResolvedValue([]);

      // Act
      await service.autocomplete(query);

      // Assert
      expect(prisma.post.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            published: true,
            title: {
              contains: 'nestjs', // Trimmed
              mode: 'insensitive',
            },
          },
        }),
      );
    });

    it('should order by likesCount descending', async () => {
      // Arrange
      const query = 'javascript';
      jest.spyOn(prisma.post, 'findMany').mockResolvedValue([]);

      // Act
      await service.autocomplete(query);

      // Assert
      expect(prisma.post.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: {
            likesCount: 'desc',
          },
        }),
      );
    });
  });

  describe('edge cases', () => {
    it('should handle special characters in query', async () => {
      const searchDto: SearchPostsDto = {
        query: 'C# programming',
      };

      jest.spyOn(prisma.post, 'findMany').mockResolvedValue([]);
      jest.spyOn(prisma.post, 'count').mockResolvedValue(0);

      await service.searchPosts(searchDto);

      expect(prisma.post.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            published: true,
            OR: [
              { title: { contains: 'C# programming', mode: 'insensitive' } },
              { content: { contains: 'C# programming', mode: 'insensitive' } },
            ],
          },
        }),
      );
    });

    it('should handle very long queries', async () => {
      const longQuery = 'a'.repeat(100);
      const searchDto: SearchPostsDto = {
        query: longQuery,
      };

      jest.spyOn(prisma.post, 'findMany').mockResolvedValue([]);
      jest.spyOn(prisma.post, 'count').mockResolvedValue(0);

      await service.searchPosts(searchDto);

      expect(prisma.post.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            published: true,
            OR: [
              { title: { contains: longQuery, mode: 'insensitive' } },
              { content: { contains: longQuery, mode: 'insensitive' } },
            ],
          },
        }),
      );
    });

    it('should handle pagination with zero results', async () => {
      const searchDto: SearchPostsDto = {
        query: 'nonexistent',
        page: 10,
        limit: 10,
      };

      jest.spyOn(prisma.post, 'findMany').mockResolvedValue([]);
      jest.spyOn(prisma.post, 'count').mockResolvedValue(0);

      const result = await service.searchPosts(searchDto);

      expect(result.results).toEqual([]);
      expect(result.page).toBe(10);
      expect(result.total).toBe(0);
      expect(result.totalPages).toBe(0);
      expect(result.hasNext).toBe(false);
      expect(result.hasPrev).toBe(true);
    });
  });
});
