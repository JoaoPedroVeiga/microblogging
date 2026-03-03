import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedRequest } from 'src/shared/interfaces/request.interface';
import { UserPayload } from 'src/shared/interfaces/user-payload.interface';

export const CurrentUser = createParamDecorator(
  <K extends keyof UserPayload>(
    data: K | undefined,
    ctx: ExecutionContext,
  ): UserPayload | UserPayload[K] => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user as UserPayload;

    if (!user) {
      throw new Error('Usuário não autenticado');
    }

    return data ? user[data] : user;
  },
);
