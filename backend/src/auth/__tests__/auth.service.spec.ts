import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';

import { AuthService } from '../auth.service';
import { EmailUtil } from '../../common/utils/email.util';
import { HashUtil } from '../../common/utils/hash.util';
import { RegisterDto } from '../dto/register.dto';
import { LoginDto } from '../dto/login.dto';
import { UserRole } from '@prisma/client';
import {
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'prisma/prisma.service';

// Mock de HashUtil
jest.mock('../../common/utils/hash.util');

// Mock de PrismaService
const mockPrismaService = {
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  passwordResetToken: {
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  $transaction: jest.fn(),
};

// Mock de JwtService
const mockJwtService = {
  sign: jest.fn(),
  verify: jest.fn(),
};

// Mock de ConfigService
const mockConfigService = {
  get: jest.fn(),
};

// Mock de EmailUtil
const mockEmailUtil = {
  sendPasswordResetEmail: jest.fn(),
};

describe('AuthService', () => {
  let authService: AuthService;
  let prismaService: PrismaService;
  let jwtService: JwtService;
  let emailUtil: EmailUtil;
  let loggerErrorSpy: jest.SpyInstance;

  beforeEach(async () => {
    // Suprimir logs de erro durante os testes
    loggerErrorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: EmailUtil, useValue: mockEmailUtil },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
    prismaService = module.get<PrismaService>(PrismaService);
    jwtService = module.get<JwtService>(JwtService);
    emailUtil = module.get<EmailUtil>(EmailUtil);

    // Resetar todos os mocks
    jest.clearAllMocks();
  });

  afterEach(() => {
    // Restaurar logs após cada teste
    loggerErrorSpy.mockRestore();
  });

  // Dados de teste
  const mockUser = {
    id: 'user-123',
    email: 'test@example.com',
    username: 'testuser',
    name: 'Test User',
    password: 'hashed-password',
    bio: 'Test bio',
    avatar: null,
    role: UserRole.USER,
    totalLikes: 0,
    refreshToken: null,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastLogin: null,
  };

  const mockTokenResponse = {
    accessToken: 'mock-access-token',
    refreshToken: 'mock-refresh-token',
  };

  const mockAuthResponse = {
    user: {
      id: mockUser.id,
      email: mockUser.email,
      username: mockUser.username,
      name: mockUser.name,
      bio: mockUser.bio,
      avatar: mockUser.avatar,
      role: mockUser.role,
      totalLikes: mockUser.totalLikes,
    },
    ...mockTokenResponse,
  };

  // Testes para register()
  describe('register', () => {
    const registerDto: RegisterDto = {
      email: 'test@example.com',
      username: 'testuser',
      password: 'Test@1234',
      name: 'Test User',
      bio: 'Test bio',
    };

    beforeEach(() => {
      (HashUtil.hashPassword as jest.Mock).mockResolvedValue('hashed-password');
      (jwtService.sign as jest.Mock)
        .mockReturnValueOnce('mock-access-token')
        .mockReturnValueOnce('mock-refresh-token');
    });

    it('should successfully register a new user', async () => {
      // Configurar mocks
      mockPrismaService.user.findUnique
        .mockResolvedValueOnce(null) // Email não existe
        .mockResolvedValueOnce(null); // Username não existe

      mockPrismaService.user.create.mockResolvedValue(mockUser);
      mockPrismaService.user.update.mockResolvedValue(mockUser);

      // Executar
      const result = await authService.register(registerDto);

      // Verificar
      expect(prismaService.user.findUnique).toHaveBeenCalledTimes(2);
      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: { email: registerDto.email },
      });
      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: { username: registerDto.username },
      });

      expect(HashUtil.hashPassword).toHaveBeenCalledWith(registerDto.password);

      expect(prismaService.user.create).toHaveBeenCalledWith({
        data: {
          email: registerDto.email,
          username: registerDto.username,
          name: registerDto.name,
          password: 'hashed-password',
          bio: registerDto.bio,
          role: UserRole.USER,
        },
        select: expect.any(Object),
      });

      expect(jwtService.sign).toHaveBeenCalledTimes(2);
      expect(prismaService.user.update).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        data: { refreshToken: 'mock-refresh-token' },
      });

      expect(result).toEqual(mockAuthResponse);
    });

    it('should throw ConflictException if email already exists', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      await expect(authService.register(registerDto)).rejects.toThrow(
        ConflictException,
      );
      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: { email: registerDto.email },
      });
    });

    it('should throw ConflictException if username already exists', async () => {
      mockPrismaService.user.findUnique
        .mockResolvedValueOnce(null) // Email não existe
        .mockResolvedValueOnce(mockUser); // Username existe

      await expect(authService.register(registerDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should use username as name if name is not provided', async () => {
      const minimalDto: RegisterDto = {
        email: 'test@example.com',
        username: 'testuser',
        password: 'Test@1234',
      };

      mockPrismaService.user.findUnique
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null);

      mockPrismaService.user.create.mockResolvedValue({
        ...mockUser,
        name: minimalDto.username,
      });

      await authService.register(minimalDto);

      expect(prismaService.user.create).toHaveBeenCalledWith({
        data: {
          email: minimalDto.email,
          username: minimalDto.username,
          name: minimalDto.username,
          password: 'hashed-password',
          bio: undefined,
          role: UserRole.USER,
        },
        select: expect.any(Object),
      });
    });

    it('should handle registration with optional bio', async () => {
      const dtoWithoutBio: RegisterDto = {
        email: 'test@example.com',
        username: 'testuser',
        password: 'Test@1234',
        name: 'Test User',
      };

      mockPrismaService.user.findUnique
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null);

      await authService.register(dtoWithoutBio);

      expect(prismaService.user.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          bio: undefined,
        }),
        select: expect.any(Object),
      });
    });
  });

  // Testes para login()
  describe('login', () => {
    const loginDto: LoginDto = {
      email: 'test@example.com',
      password: 'Test@1234',
    };

    beforeEach(() => {
      (HashUtil.comparePassword as jest.Mock).mockResolvedValue(true);
      (jwtService.sign as jest.Mock)
        .mockReturnValueOnce('mock-access-token')
        .mockReturnValueOnce('mock-refresh-token');
    });

    it('should successfully login with valid credentials', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.user.update.mockResolvedValue(mockUser);

      const result = await authService.login(loginDto);

      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: { email: loginDto.email },
      });

      expect(HashUtil.comparePassword).toHaveBeenCalledWith(
        loginDto.password,
        mockUser.password,
      );

      expect(prismaService.user.update).toHaveBeenCalledTimes(2);
      expect(prismaService.user.update).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        data: { lastLogin: expect.any(Date) },
      });

      expect(jwtService.sign).toHaveBeenCalledTimes(2);
      expect(result).toEqual(mockAuthResponse);
    });

    it('should throw UnauthorizedException if user not found', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(authService.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: { email: loginDto.email },
      });
    });

    it('should throw UnauthorizedException if account is inactive', async () => {
      const inactiveUser = { ...mockUser, isActive: false };
      mockPrismaService.user.findUnique.mockResolvedValue(inactiveUser);

      await expect(authService.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: { email: loginDto.email },
      });
    });

    it('should throw UnauthorizedException if password is invalid', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      (HashUtil.comparePassword as jest.Mock).mockResolvedValue(false);

      await expect(authService.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
      expect(HashUtil.comparePassword).toHaveBeenCalledWith(
        loginDto.password,
        mockUser.password,
      );
    });

    it('should update lastLogin on successful login', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.user.update.mockResolvedValue(mockUser);

      await authService.login(loginDto);

      expect(prismaService.user.update).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        data: { lastLogin: expect.any(Date) },
      });
    });
  });

  // Testes para refreshToken()
  describe('refreshToken', () => {
    const refreshToken = 'valid-refresh-token';
    const mockPayload = {
      sub: mockUser.id,
      email: mockUser.email,
      username: mockUser.username,
      role: mockUser.role,
    };

    beforeEach(() => {
      (jwtService.verify as jest.Mock).mockReturnValue(mockPayload);
      // Resetar mocks antes de configurar para evitar interferência de outros testes
      (jwtService.sign as jest.Mock).mockReset();
      (jwtService.sign as jest.Mock)
        .mockReturnValueOnce('new-access-token')
        .mockReturnValueOnce('new-refresh-token');
    });

    it('should successfully refresh token with valid refresh token', async () => {
      // Configurar ConfigService para retornar undefined (usará fallback)
      (mockConfigService.get as jest.Mock).mockReturnValue(undefined);
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.user.update.mockResolvedValue(mockUser);

      const result = await authService.refreshToken(refreshToken);

      expect(jwtService.verify).toHaveBeenCalledWith(refreshToken, {
        secret: 'fallback-refresh-secret',
      });

      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: {
          id: mockPayload.sub,
          refreshToken: refreshToken,
        },
      });

      expect(jwtService.sign).toHaveBeenCalledTimes(2);
      expect(prismaService.user.update).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        data: { refreshToken: 'new-refresh-token' },
      });

      expect(result).toEqual({
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
      });
    });

    it('should throw UnauthorizedException if JWT verification fails', async () => {
      (jwtService.verify as jest.Mock).mockImplementation(() => {
        throw new Error('Invalid token');
      });

      await expect(authService.refreshToken(refreshToken)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException if user not found with token', async () => {
      (jwtService.verify as jest.Mock).mockReturnValue(mockPayload);
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(authService.refreshToken(refreshToken)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException if account is inactive', async () => {
      (jwtService.verify as jest.Mock).mockReturnValue(mockPayload);
      const inactiveUser = { ...mockUser, isActive: false };
      mockPrismaService.user.findUnique.mockResolvedValue(inactiveUser);

      await expect(authService.refreshToken(refreshToken)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should use JWT_REFRESH_SECRET from config if available', async () => {
      (jwtService.verify as jest.Mock).mockReturnValue(mockPayload);
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.user.update.mockResolvedValue(mockUser);

      // Simular ConfigService.get retornando um valor
      (mockConfigService.get as jest.Mock).mockReturnValue(
        'custom-refresh-secret',
      );

      await authService.refreshToken(refreshToken);

      expect(jwtService.verify).toHaveBeenCalledWith(refreshToken, {
        secret: 'custom-refresh-secret',
      });
    });
  });

  // Testes para logout()
  describe('logout', () => {
    it('should successfully logout user by setting refreshToken to null', async () => {
      mockPrismaService.user.update.mockResolvedValue(mockUser);

      const result = await authService.logout('user-123');

      expect(prismaService.user.update).toHaveBeenCalledWith({
        where: { id: 'user-123' },
        data: { refreshToken: null },
      });

      expect(result).toEqual({ message: 'Logout realizado com sucesso' });
    });

    it('should handle logout for non-existent user gracefully', async () => {
      mockPrismaService.user.update.mockResolvedValue(null);

      const result = await authService.logout('non-existent-id');

      expect(prismaService.user.update).toHaveBeenCalledWith({
        where: { id: 'non-existent-id' },
        data: { refreshToken: null },
      });

      expect(result).toEqual({ message: 'Logout realizado com sucesso' });
    });
  });

  // Testes para getProfile()
  describe('getProfile', () => {
    const mockProfileResponse = {
      ...mockUser,
      _count: {
        posts: 5,
        comments: 10,
        likes: 15,
      },
    };

    it('should return user profile with counts', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockProfileResponse);

      const result = await authService.getProfile('user-123');

      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: { id: 'user-123' },
        select: {
          id: true,
          email: true,
          username: true,
          name: true,
          bio: true,
          avatar: true,
          role: true,
          totalLikes: true,
          createdAt: true,
          lastLogin: true,
          isActive: true,
          updatedAt: true,
          _count: {
            select: {
              posts: true,
              comments: true,
              likes: true,
            },
          },
        },
      });

      expect(result).toEqual(mockProfileResponse);
    });

    it('should throw NotFoundException if user not found', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(authService.getProfile('non-existent-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // Testes para forgotPassword()
  describe('forgotPassword', () => {
    const email = 'test@example.com';

    beforeEach(() => {
      (HashUtil.generateRandomToken as jest.Mock).mockReturnValue(
        'reset-token-123',
      );
    });

    it('should create reset token and send email when user exists', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.passwordResetToken.create.mockResolvedValue({});
      mockEmailUtil.sendPasswordResetEmail.mockResolvedValue(undefined);

      const result = await authService.forgotPassword(email);

      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: { email },
      });

      expect(HashUtil.generateRandomToken).toHaveBeenCalled();

      expect(prismaService.passwordResetToken.create).toHaveBeenCalledWith({
        data: {
          token: 'reset-token-123',
          expiresAt: expect.any(Date),
          userId: mockUser.id,
        },
      });

      expect(emailUtil.sendPasswordResetEmail).toHaveBeenCalledWith(
        email,
        'reset-token-123',
      );

      expect(result).toEqual({
        message: 'Se o email existir, você receberá um link de recuperação',
      });
    });

    it('should return success message even when user does not exist', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      const result = await authService.forgotPassword(email);

      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: { email },
      });

      expect(prismaService.passwordResetToken.create).not.toHaveBeenCalled();
      expect(emailUtil.sendPasswordResetEmail).not.toHaveBeenCalled();

      expect(result).toEqual({
        message: 'Se o email existir, você receberá um link de recuperação',
      });
    });

    it('should handle email sending failure gracefully', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.passwordResetToken.create.mockResolvedValue({});
      mockEmailUtil.sendPasswordResetEmail.mockRejectedValue(
        new Error('SMTP error'),
      );

      const result = await authService.forgotPassword(email);

      expect(prismaService.passwordResetToken.create).toHaveBeenCalled();
      expect(emailUtil.sendPasswordResetEmail).toHaveBeenCalled();

      // Deve retornar sucesso mesmo com erro de email
      expect(result).toEqual({
        message: 'Se o email existir, você receberá um link de recuperação',
      });
    });

    it('should set token expiration to 1 hour from now', async () => {
      const now = Date.now();
      jest.spyOn(Date, 'now').mockReturnValue(now);

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      await authService.forgotPassword(email);

      expect(prismaService.passwordResetToken.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          expiresAt: new Date(now + 60 * 60 * 1000), // 1 hora
        }),
      });
    });
  });

  // Testes para resetPassword()
  describe('resetPassword', () => {
    const token = 'valid-reset-token';
    const newPassword = 'NewP@ss123';

    const mockResetToken = {
      id: 'token-123',
      token,
      expiresAt: new Date(Date.now() + 3600000), // 1 hora no futuro
      used: false,
      userId: mockUser.id,
      user: mockUser,
    };

    beforeEach(() => {
      (HashUtil.hashPassword as jest.Mock).mockResolvedValue(
        'new-hashed-password',
      );
    });

    it('should successfully reset password with valid token', async () => {
      mockPrismaService.passwordResetToken.findFirst.mockResolvedValue(
        mockResetToken,
      );
      mockPrismaService.$transaction.mockResolvedValue([
        mockUser,
        mockResetToken,
      ]);

      const result = await authService.resetPassword(token, newPassword);

      expect(prismaService.passwordResetToken.findFirst).toHaveBeenCalledWith({
        where: {
          token,
          used: false,
          expiresAt: { gt: expect.any(Date) },
        },
        include: { user: true },
      });

      expect(HashUtil.hashPassword).toHaveBeenCalledWith(newPassword);

      expect(prismaService.$transaction).toHaveBeenCalledWith([
        prismaService.user.update({
          where: { id: mockResetToken.userId },
          data: { password: 'new-hashed-password' },
        }),
        prismaService.passwordResetToken.update({
          where: { id: mockResetToken.id },
          data: { used: true },
        }),
      ]);

      expect(result).toEqual({ message: 'Senha redefinida com sucesso' });
    });

    it('should throw BadRequestException if token not found', async () => {
      mockPrismaService.passwordResetToken.findFirst.mockResolvedValue(null);

      await expect(
        authService.resetPassword(token, newPassword),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if token is expired', async () => {
      // Quando o token está expirado, a query findFirst retorna null
      // porque a condição expiresAt: { gt: new Date() } não é satisfeita
      mockPrismaService.passwordResetToken.findFirst.mockResolvedValue(null);

      await expect(
        authService.resetPassword(token, newPassword),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if token is already used', async () => {
      // Quando o token já foi usado, a query findFirst retorna null
      // porque a condição used: false não é satisfeita
      mockPrismaService.passwordResetToken.findFirst.mockResolvedValue(null);

      await expect(
        authService.resetPassword(token, newPassword),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // Testes para generateTokens() (método privado)
  describe('generateTokens', () => {
    beforeEach(() => {
      // Limpar mocks antes de cada teste neste describe
      jest.clearAllMocks();
    });

    it('should generate tokens using environment variables', async () => {
      const userPayload = {
        id: 'user-123',
        email: 'test@example.com',
        username: 'testuser',
        role: UserRole.USER,
      };

      // Resetar e configurar mocks do jwtService para este teste específico
      (jwtService.sign as jest.Mock).mockReset();
      (jwtService.sign as jest.Mock)
        .mockReturnValueOnce('access-token')
        .mockReturnValueOnce('refresh-token');

      // Guardar variáveis de ambiente originais
      const originalEnv = { ...process.env };

      // Configurar variáveis de ambiente
      process.env.JWT_SECRET = 'test-secret';
      process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
      process.env.JWT_EXPIRES_IN = '30m';

      // Acessar método privado (usando any para bypass)
      const result = await (authService as any).generateTokens(userPayload);

      // Restaurar variáveis de ambiente
      process.env = originalEnv;

      expect(jwtService.sign).toHaveBeenCalledTimes(2);
      expect(jwtService.sign).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          sub: userPayload.id,
          email: userPayload.email,
          username: userPayload.username,
          role: userPayload.role,
        }),
        {
          secret: 'test-secret',
          expiresIn: '30m',
        },
      );

      expect(jwtService.sign).toHaveBeenNthCalledWith(2, expect.any(Object), {
        secret: 'test-refresh-secret',
        expiresIn: '7d',
      });

      expect(result).toEqual({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      });
    });

    it('should use fallback values if environment variables are not set', async () => {
      const userPayload = {
        id: 'user-123',
        email: 'test@example.com',
        username: 'testuser',
        role: UserRole.USER,
      };

      // Resetar e configurar mocks do jwtService para este teste específico
      (jwtService.sign as jest.Mock).mockReset();
      (jwtService.sign as jest.Mock)
        .mockReturnValueOnce('access-token')
        .mockReturnValueOnce('refresh-token');

      // Guardar e limpar variáveis de ambiente
      const originalEnv = { ...process.env };
      delete process.env.JWT_SECRET;
      delete process.env.JWT_REFRESH_SECRET;
      delete process.env.JWT_EXPIRES_IN;

      // Acessar método privado
      const result = await (authService as any).generateTokens(userPayload);

      // Restaurar variáveis de ambiente
      process.env = originalEnv;

      expect(jwtService.sign).toHaveBeenNthCalledWith(1, expect.any(Object), {
        secret: 'fallback-secret',
        expiresIn: '15m',
      });

      expect(jwtService.sign).toHaveBeenNthCalledWith(2, expect.any(Object), {
        secret: 'fallback-refresh-secret',
        expiresIn: '7d',
      });
    });
  });
});
