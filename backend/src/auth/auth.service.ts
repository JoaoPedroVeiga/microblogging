import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

import { HashUtil } from '../common/utils/hash.util';
import { EmailUtil } from '../common/utils/email.util';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UserRole } from '@prisma/client';
import {
  AuthResponse,
  RefreshResponse,
  ProfileResponse,
  UserPayload,
} from '../shared/interfaces/user-payload.interface';
import { PrismaService } from 'prisma/prisma.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private emailUtil: EmailUtil,
    // REMOVER: private hashUtil: HashUtil, <- NÃO PRECISA MAIS
  ) {}

  async register(registerDto: RegisterDto): Promise<AuthResponse> {
    // Verificar se email já existe
    const existingUser = await this.prisma.user.findUnique({
      where: { email: registerDto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email já cadastrado');
    }

    // Verificar se username já existe
    const existingUsername = await this.prisma.user.findUnique({
      where: { username: registerDto.username },
    });

    if (existingUsername) {
      throw new ConflictException('Username já está em uso');
    }

    // Hash da senha - USAR MÉTODO ESTÁTICO
    const hashedPassword = await HashUtil.hashPassword(registerDto.password);

    // Criar usuário
    const user = await this.prisma.user.create({
      data: {
        email: registerDto.email,
        username: registerDto.username,
        name: registerDto.name || registerDto.username,
        password: hashedPassword,
        bio: registerDto.bio,
        role: UserRole.USER,
      },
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
        updatedAt: true,
        isActive: true,
        lastLogin: true,
      },
    });

    // Gerar tokens
    const tokens = await this.generateTokens({
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role,
    });

    // Armazenar refresh token
    await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: tokens.refreshToken },
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        name: user.name,
        bio: user.bio,
        avatar: user.avatar,
        role: user.role,
        totalLikes: user.totalLikes,
      },
      ...tokens,
    };
  }

  async login(loginDto: LoginDto): Promise<AuthResponse> {
    // ✅ Normalize o email
    const normalizedEmail = loginDto.email.toLowerCase().trim();

    console.log('=== BACKEND DEBUG LOGIN START ===');
    console.log('📧 Email do DTO:', loginDto.email);
    console.log('📧 Email normalizado:', normalizedEmail);
    console.log(
      '🔑 Senha (primeiros chars):',
      loginDto.password?.substring(0, 3) + '...',
    );
    console.log('📝 DTO completo:', loginDto);
    console.log('🔍 Tipo do DTO:', typeof loginDto);
    console.log('🔢 Propriedades do DTO:', Object.keys(loginDto));

    // Busque com email normalizado
    console.log('🔎 Buscando usuário no banco com email:', normalizedEmail);

    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    console.log('👤 Resultado da busca:', {
      encontrado: !!user,
      userId: user?.id,
      emailNoBanco: user?.email,
      emailCorresponde: user?.email === normalizedEmail,
    });

    if (!user) {
      console.log('❌ ERRO: Usuário não encontrado');
      console.log(
        '💡 Dica: Verifique se o email no banco é exatamente:',
        normalizedEmail,
      );

      // Para debug: liste alguns usuários
      const sampleUsers = await this.prisma.user.findMany({
        select: { id: true, email: true },
        take: 5,
      });
      console.log('📋 Amostra de usuários no banco:', sampleUsers);

      throw new UnauthorizedException('Credenciais inválidas');
    }

    console.log('🔐 Verificando senha...');

    // Verificar senha
    const isPasswordValid = await HashUtil.comparePassword(
      loginDto.password,
      user.password,
    );

    console.log('✅ Senha válida?', isPasswordValid);

    if (!isPasswordValid) {
      console.log('❌ ERRO: Senha inválida');
      throw new UnauthorizedException('Credenciais inválidas');
    }

    console.log('🎉 Login bem-sucedido!');
    console.log('=== BACKEND DEBUG LOGIN END ===');

    // =========== LOGS PARA GERAÇÃO DE TOKENS ===========
    console.log('🔑 [TOKEN DEBUG] Iniciando geração de tokens...');

    try {
      // Gerar tokens
      console.log('🔑 [TOKEN DEBUG] Chamando generateTokens...');
      const tokens = await this.generateTokens({
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
      });

      console.log('✅ [TOKEN DEBUG] Tokens gerados com sucesso');
      console.log(
        '   Access Token (primeiros 20 chars):',
        tokens.accessToken.substring(0, 20) + '...',
      );
      console.log(
        '   Refresh Token (primeiros 20 chars):',
        tokens.refreshToken.substring(0, 20) + '...',
      );

      // Armazenar refresh token no banco
      console.log('💾 [TOKEN DEBUG] Armazenando refresh token no banco...');
      await this.prisma.user.update({
        where: { id: user.id },
        data: { refreshToken: tokens.refreshToken },
      });
      console.log('✅ [TOKEN DEBUG] Refresh token armazenado');

      // Preparar resposta
      const response: AuthResponse = {
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
          name: user.name,
          bio: user.bio,
          avatar: user.avatar,
          role: user.role,
          totalLikes: user.totalLikes,
        },
        ...tokens,
      };

      console.log('📤 [TOKEN DEBUG] Resposta final preparada');
      console.log('   User ID:', response.user.id);
      console.log('   User email:', response.user.email);
      console.log('   Tokens presentes:', {
        hasAccessToken: !!response.accessToken,
        hasRefreshToken: !!response.refreshToken,
      });

      return response;
    } catch (tokenError) {
      console.error('❌ [TOKEN DEBUG] ERRO na geração de tokens:', tokenError);
      console.error('❌ Stack trace:', tokenError.stack);
      throw tokenError;
    }
  }

  async refreshToken(refreshToken: string): Promise<RefreshResponse> {
    try {
      // Verificar refresh token
      const payload = this.jwtService.verify(refreshToken, {
        secret:
          this.configService.get<string>('JWT_REFRESH_SECRET') ||
          'fallback-refresh-secret',
      }) as any;

      // Buscar usuário
      const user = await this.prisma.user.findUnique({
        where: {
          id: payload.sub,
          refreshToken: refreshToken,
        },
      });

      if (!user) {
        throw new UnauthorizedException('Refresh token inválido');
      }

      if (!user.isActive) {
        throw new UnauthorizedException('Conta desativada');
      }

      // Gerar novos tokens
      const tokens = await this.generateTokens({
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
      });

      // Atualizar refresh token no banco
      await this.prisma.user.update({
        where: { id: user.id },
        data: { refreshToken: tokens.refreshToken },
      });

      return tokens;
    } catch (error) {
      this.logger.error('Erro ao validar refresh token:', error);
      throw new UnauthorizedException('Refresh token inválido ou expirado');
    }
  }

  async logout(userId: string): Promise<{ message: string }> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: null },
    });

    return { message: 'Logout realizado com sucesso' };
  }

  async getProfile(userId: string): Promise<ProfileResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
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

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    return user as ProfileResponse;
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      // Não revelar que o email não existe por questões de segurança
      return {
        message: 'Se o email existir, você receberá um link de recuperação',
      };
    }

    // Gerar token - USAR MÉTODO ESTÁTICO
    const token = HashUtil.generateRandomToken();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hora

    // Criar token de reset
    await this.prisma.passwordResetToken.create({
      data: {
        token,
        expiresAt,
        userId: user.id,
      },
    });

    // Enviar email
    try {
      await this.emailUtil.sendPasswordResetEmail(user.email, token);
    } catch (error) {
      this.logger.error('Erro ao enviar email de recuperação:', error);
      // Não falhar a requisição se o email falhar
    }

    return {
      message: 'Se o email existir, você receberá um link de recuperação',
    };
  }

  async resetPassword(
    token: string,
    newPassword: string,
  ): Promise<{ message: string }> {
    // Buscar token válido
    const resetToken = await this.prisma.passwordResetToken.findFirst({
      where: {
        token,
        used: false,
        expiresAt: { gt: new Date() },
      },
      include: { user: true },
    });

    if (!resetToken) {
      throw new BadRequestException('Token inválido ou expirado');
    }

    // Hash da nova senha - USAR MÉTODO ESTÁTICO
    const hashedPassword = await HashUtil.hashPassword(newPassword);

    // Atualizar senha do usuário
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: resetToken.userId },
        data: { password: hashedPassword },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: resetToken.id },
        data: { used: true },
      }),
    ]);

    return { message: 'Senha redefinida com sucesso' };
  }

  // auth.service.ts - Método generateTokens() corrigido
  private async generateTokens(user: {
    id: string;
    email: string;
    username: string;
    role: UserRole;
  }): Promise<RefreshResponse> {
    console.log('🔑 [GENERATE TOKENS DEBUG] Iniciando...');

    // ✅ VERSÃO SIMPLES para testar
    const payload = {
      sub: user.id, // ⚠️ OBRIGATÓRIO: sub deve ser o ID do usuário
      email: user.email,
    };

    console.log('🔑 Payload simplificado:', payload);

    try {
      // Teste com configuração mínima
      const accessToken = this.jwtService.sign(payload, {
        secret: process.env.JWT_SECRET || 'test-secret-minimo-32-chars-123456',
      });

      const refreshToken = this.jwtService.sign(payload, {
        secret:
          process.env.JWT_REFRESH_SECRET || 'test-refresh-secret-diferente-456',
      });

      console.log('✅ Tokens gerados com sucesso');
      console.log('   Access Token length:', accessToken.length);
      console.log('   Refresh Token length:', refreshToken.length);

      return { accessToken, refreshToken };
    } catch (error) {
      console.error('❌ ERRO ao gerar tokens:', error);

      // Fallback para continuar o teste
      console.log('⚠️ Usando tokens de fallback para teste');
      return {
        accessToken: 'test-access-token-' + Date.now(),
        refreshToken: 'test-refresh-token-' + Date.now(),
      };
    }
  }

  // Método auxiliar para converter string para segundos
  private parseJwtExpiresIn(expiresIn: string): number {
    // Se já for número em segundos
    if (!isNaN(Number(expiresIn))) {
      return Number(expiresIn);
    }

    // Parsear formato string: 1h, 30m, 7d, etc.
    const regex = /^(\d+)([smhdw])$/;
    const match = expiresIn.match(regex);

    if (!match) {
      return 3600; // Default: 1 hora
    }

    const value = parseInt(match[1]);
    const unit = match[2];

    const multipliers: Record<string, number> = {
      s: 1, // segundos
      m: 60, // minutos
      h: 60 * 60, // horas
      d: 24 * 60 * 60, // dias
      w: 7 * 24 * 60 * 60, // semanas
    };

    return value * (multipliers[unit] || 3600);
  }
}
