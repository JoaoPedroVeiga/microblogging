// src/search/search.controller.spec.ts (TESTE QUE FUNCIONA COM SEU CÓDIGO)
import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { SearchController } from './search.controller';
import { SearchService } from './search.service';
import { SearchPostsDto } from './dto/request/search-posts.dto';
import { SearchResponseDto } from './dto/response/search-result.dto';

// Criamos um mock manual para evitar problemas com o CacheInterceptor
class MockSearchService {
  searchPosts = jest.fn();
  autocomplete = jest.fn();
}

describe('SearchController', () => {
  let controller: SearchController;
  let searchService: MockSearchService;

  const mockSearchResponse: SearchResponseDto = {
    results: [
      {
        id: 'post-123',
        title: 'NestJS Tutorial',
        excerpt: 'Learn NestJS with this...',
        image: null,
        likesCount: 10,
        commentsCount: 5,
        author: {
          id: 'user-123',
          username: 'johndoe',
          name: 'John Doe',
          avatar: null,
        },
        createdAt: new Date('2024-01-15T10:00:00Z'),
      },
    ],
    page: 1,
    limit: 10,
    total: 1,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  };

  const mockAutocompleteResult = [
    { id: 'post-1', title: 'NestJS Fundamentals' },
    { id: 'post-2', title: 'Advanced NestJS' },
  ];

  beforeEach(() => {
    // Criamos o service mockado
    searchService = new MockSearchService();

    // Criamos o controller manualmente, injetando o service mock
    // Isso evita os problemas com o CacheInterceptor
    controller = new SearchController(
      searchService as unknown as SearchService,
    );

    // Reset dos mocks
    jest.clearAllMocks();
  });

  describe('searchPosts', () => {
    it('should search posts with valid query', async () => {
      // Arrange
      const searchDto: SearchPostsDto = { query: 'nestjs' };
      searchService.searchPosts.mockResolvedValue(mockSearchResponse);

      // Act
      const result = await controller.searchPosts(searchDto);

      // Assert - AGORA com page e limit defaults
      expect(searchService.searchPosts).toHaveBeenCalledWith({
        query: 'nestjs',
        page: 1, // ← Adicionado pelo controller
        limit: 10, // ← Adicionado pelo controller
      });
      expect(result).toEqual(mockSearchResponse);
    });

    it('should reject short queries (< 2 chars)', async () => {
      // Arrange
      const searchDto: SearchPostsDto = { query: 'a' };

      // Act & Assert
      await expect(controller.searchPosts(searchDto)).rejects.toThrow(
        BadRequestException,
      );
      expect(searchService.searchPosts).not.toHaveBeenCalled();
    });

    it('should reject queries with only whitespace', async () => {
      // Arrange
      const searchDto: SearchPostsDto = { query: '  ' };

      // Act & Assert
      await expect(controller.searchPosts(searchDto)).rejects.toThrow(
        BadRequestException,
      );
      expect(searchService.searchPosts).not.toHaveBeenCalled();
    });

    it('should pass query as is to service (with defaults)', async () => {
      // Arrange
      const searchDto: SearchPostsDto = { query: '  nestjs  ' };
      searchService.searchPosts.mockResolvedValue(mockSearchResponse);

      // Act
      await controller.searchPosts(searchDto);

      // Assert - AGORA com page e limit defaults
      expect(searchService.searchPosts).toHaveBeenCalledWith({
        query: '  nestjs  ',
        page: 1, // ← Adicionado pelo controller
        limit: 10, // ← Adicionado pelo controller
      });
    });

    it('should pass pagination parameters to service', async () => {
      // Arrange
      const searchDto: SearchPostsDto = {
        query: 'nestjs',
        page: 2,
        limit: 20,
      };
      searchService.searchPosts.mockResolvedValue(mockSearchResponse);

      // Act
      await controller.searchPosts(searchDto);

      // Assert
      expect(searchService.searchPosts).toHaveBeenCalledWith({
        query: 'nestjs',
        page: 2,
        limit: 20,
      });
    });

    it('should use default pagination when not provided', async () => {
      // Arrange
      const searchDto: SearchPostsDto = { query: 'nestjs' };
      searchService.searchPosts.mockResolvedValue(mockSearchResponse);

      // Act
      await controller.searchPosts(searchDto);

      // Assert
      expect(searchService.searchPosts).toHaveBeenCalledWith({
        query: 'nestjs',
        page: 1,
        limit: 10,
      });
    });
  });

  describe('autocomplete', () => {
    it('should return autocomplete suggestions', async () => {
      // Arrange
      const query = 'nest';
      searchService.autocomplete.mockResolvedValue(mockAutocompleteResult);

      // Act
      const result = await controller.autocomplete(query);

      // Assert
      expect(searchService.autocomplete).toHaveBeenCalledWith(query, 5);
      expect(result).toEqual(mockAutocompleteResult);
    });

    it('should return empty array for short query', async () => {
      // Arrange
      const query = 'n';

      // Act
      const result = await controller.autocomplete(query);

      // Assert
      expect(result).toEqual([]);
      expect(searchService.autocomplete).not.toHaveBeenCalled();
    });

    it('should handle empty query', async () => {
      // Arrange
      const query = '';

      // Act
      const result = await controller.autocomplete(query);

      // Assert
      expect(result).toEqual([]);
      expect(searchService.autocomplete).not.toHaveBeenCalled();
    });

    it('should respect custom limit', async () => {
      // Arrange
      const query = 'typescript';
      const limit = 10;
      searchService.autocomplete.mockResolvedValue(mockAutocompleteResult);

      // Act
      const result = await controller.autocomplete(query, limit);

      // Assert
      expect(searchService.autocomplete).toHaveBeenCalledWith(query, 10);
      expect(result).toEqual(mockAutocompleteResult);
    });

    it('should use default limit when not provided', async () => {
      // Arrange
      const query = 'javascript';
      searchService.autocomplete.mockResolvedValue(mockAutocompleteResult);

      // Act
      const result = await controller.autocomplete(query);

      // Assert
      expect(searchService.autocomplete).toHaveBeenCalledWith(query, 5);
      expect(result).toEqual(mockAutocompleteResult);
    });

    it('should pass query as is to service', async () => {
      // Arrange
      const query = '  nestjs  ';
      searchService.autocomplete.mockResolvedValue([]);

      // Act
      await controller.autocomplete(query);

      // Assert
      expect(searchService.autocomplete).toHaveBeenCalledWith('  nestjs  ', 5);
    });
  });
});
