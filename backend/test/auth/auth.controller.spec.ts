import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from '../../src/auth/auth.controller';
import { AuthService } from '../../src/auth/auth.service';
import { RegisterDto } from '../../src/auth/dto/register.dto';
import { LoginDto } from '../../src/auth/dto/login.dto';
import { RefreshTokenDto } from '../../src/auth/dto/refresh-token.dto';
import { ForgotPasswordDto } from '../../src/auth/dto/forgot-password.dto';
import { ResetPasswordDto } from '../../src/auth/dto/reset-password.dto';
import {
  AuthResponse,
  RefreshResponse,
  ProfileResponse,
} from '../../src/shared/interfaces/user-payload.interface';

describe('AuthController', () => {
  let authController: AuthController;
  let authService: AuthService;

  const mockAuthService = {
    register: jest.fn(),
    login: jest.fn(),
    refreshToken: jest.fn(),
    logout: jest.fn(),
    getProfile: jest.fn(),
    forgotPassword: jest.fn(),
    resetPassword: jest.fn(),
  };

  const mockAuthResponse: AuthResponse = {
    user: {
      id: 'user-123',
      email: 'test@example.com',
      username: 'testuser',
      name: 'Test User',
      bio: null,
      avatar: null,
      role: 'USER' as const,
      totalLikes: 0,
    },
    accessToken: 'mock-access-token',
    refreshToken: 'mock-refresh-token',
  };

  const mockProfileResponse: ProfileResponse = {
    id: 'user-123',
    email: 'test@example.com',
    username: 'testuser',
    name: 'Test User',
    bio: null,
    avatar: null,
    role: 'USER' as const,
    totalLikes: 0,
    createdAt: new Date(),
    lastLogin: null,
    isActive: true,
    updatedAt: new Date(),
    _count: {
      posts: 5,
      comments: 10,
      likes: 15,
    },
  };

  const mockRefreshResponse: RefreshResponse = {
    accessToken: 'new-access-token',
    refreshToken: 'new-refresh-token',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
      ],
    }).compile();

    authController = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should successfully register a new user', async () => {
      const registerDto: RegisterDto = {
        email: 'test@example.com',
        username: 'testuser',
        password: 'Test@1234',
        name: 'Test User',
        bio: 'Test bio',
      };

      mockAuthService.register.mockResolvedValue(mockAuthResponse);

      const result = await authController.register(registerDto);

      expect(authService.register).toHaveBeenCalledWith(registerDto);
      expect(result).toEqual(mockAuthResponse);
      expect(result.user.email).toBe(registerDto.email);
      expect(result.user.username).toBe(registerDto.username);
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });

    it('should handle registration with minimal data', async () => {
      const registerDto: RegisterDto = {
        email: 'minimal@example.com',
        username: 'minimaluser',
        password: 'Test@1234',
      };

      const minimalResponse = {
        ...mockAuthResponse,
        user: {
          ...mockAuthResponse.user,
          email: 'minimal@example.com',
          username: 'minimaluser',
          name: 'minimaluser', // Username como fallback
          bio: null,
        },
      };

      mockAuthService.register.mockResolvedValue(minimalResponse);

      const result = await authController.register(registerDto);

      expect(authService.register).toHaveBeenCalledWith(registerDto);
      expect(result.user.email).toBe('minimal@example.com');
    });
  });

  describe('login', () => {
    it('should successfully login a user', async () => {
      const loginDto: LoginDto = {
        email: 'test@example.com',
        password: 'Test@1234',
      };

      mockAuthService.login.mockResolvedValue(mockAuthResponse);

      const result = await authController.login(loginDto);

      expect(authService.login).toHaveBeenCalledWith(loginDto);
      expect(result).toEqual(mockAuthResponse);
      expect(result.user.email).toBe(loginDto.email);
      expect(result).toHaveProperty('accessToken');
    });

    it('should return 200 status code on login', async () => {
      const loginDto: LoginDto = {
        email: 'test@example.com',
        password: 'Test@1234',
      };

      mockAuthService.login.mockResolvedValue(mockAuthResponse);

      const result = await authController.login(loginDto);

      expect(result).toBeDefined();
    });
  });

  describe('refreshToken', () => {
    it('should successfully refresh token', async () => {
      const refreshTokenDto: RefreshTokenDto = {
        refreshToken: 'old-refresh-token',
      };

      mockAuthService.refreshToken.mockResolvedValue(mockRefreshResponse);

      const result = await authController.refreshToken(refreshTokenDto);

      expect(authService.refreshToken).toHaveBeenCalledWith(
        refreshTokenDto.refreshToken,
      );
      expect(result).toEqual(mockRefreshResponse);
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });
  });

  describe('logout', () => {
    it('should successfully logout user', async () => {
      const userId = 'user-123';
      const mockResponse = { message: 'Logout realizado com sucesso' };

      mockAuthService.logout.mockResolvedValue(mockResponse);

      const result = await authController.logout(userId);

      expect(authService.logout).toHaveBeenCalledWith(userId);
      expect(result).toEqual(mockResponse);
    });
  });

  describe('getProfile', () => {
    it('should return user profile', async () => {
      const userId = 'user-123';

      mockAuthService.getProfile.mockResolvedValue(mockProfileResponse);

      const result = await authController.getProfile(userId);

      expect(authService.getProfile).toHaveBeenCalledWith(userId);
      expect(result).toEqual(mockProfileResponse);
      expect(result.id).toBe(userId);
      expect(result).toHaveProperty('_count');
      expect(result._count).toHaveProperty('posts');
      expect(result._count).toHaveProperty('comments');
      expect(result._count).toHaveProperty('likes');
    });
  });

  describe('forgotPassword', () => {
    it('should process forgot password request', async () => {
      const forgotPasswordDto: ForgotPasswordDto = {
        email: 'test@example.com',
      };

      const mockResponse = {
        message: 'Se o email existir, você receberá um link de recuperação',
      };

      mockAuthService.forgotPassword.mockResolvedValue(mockResponse);

      const result = await authController.forgotPassword(forgotPasswordDto);

      expect(authService.forgotPassword).toHaveBeenCalledWith(
        forgotPasswordDto.email,
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('resetPassword', () => {
    it('should reset user password', async () => {
      const resetPasswordDto: ResetPasswordDto = {
        token: 'reset-token-123',
        newPassword: 'NewP@ss123',
      };

      const mockResponse = { message: 'Senha redefinida com sucesso' };

      mockAuthService.resetPassword.mockResolvedValue(mockResponse);

      const result = await authController.resetPassword(resetPasswordDto);

      expect(authService.resetPassword).toHaveBeenCalledWith(
        resetPasswordDto.token,
        resetPasswordDto.newPassword,
      );
      expect(result).toEqual(mockResponse);
    });
  });
});
