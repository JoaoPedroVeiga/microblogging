// src/auth/strategies/jwt.strategy.ts - Token via cookie (com fallback para Bearer)
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { PrismaService } from 'prisma/prisma.service';
import { UserPayload } from 'src/shared/interfaces/user-payload.interface';
import { COOKIE_ACCESS_TOKEN } from '../constants/cookie.constants';

function extractJwtFromCookieOrBearer(req: Request): string | null {
  const fromCookie = req?.cookies?.[COOKIE_ACCESS_TOKEN];
  if (fromCookie) return fromCookie;
  return ExtractJwt.fromAuthHeaderAsBearerToken()(req);
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: extractJwtFromCookieOrBearer,
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET') || 'fallback-secret',
    });
  }

  async validate(payload: any): Promise<UserPayload> {
    console.log('🔍 JWT Payload recebido:', payload);
    console.log('🔍 Buscando usuário com sub:', payload.sub);

    // IMPORTANTE: payload.sub PODE ser string ou objeto
    const userId =
      typeof payload.sub === 'string' ? payload.sub : payload.sub?.id;

    if (!userId) {
      console.log('❌ Não encontrou userId no payload');
      throw new UnauthorizedException('Token inválido');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    console.log('🔍 Resultado da busca no banco:', user);

    if (!user) {
      console.log(`❌ Usuário com ID ${userId} não existe no banco`);
      throw new UnauthorizedException('Usuário não encontrado');
    }

    if (!user.isActive) {
      console.log(`❌ Usuário ${userId} está inativo`);
      throw new UnauthorizedException('Usuário inativo');
    }

    console.log(`✅ Usuário ${user.id} validado com sucesso`);

    return {
      id: user.id,
      sub: user.id,
      email: user.email,
      username: user.username,
      role: user.role,
      iat: payload.iat,
      exp: payload.exp,
    };
  }
}
