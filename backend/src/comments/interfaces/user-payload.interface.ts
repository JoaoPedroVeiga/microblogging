import { UserRole } from '@prisma/client';

export interface UserPayload {
  id: string;
  sub: string;
  email: string;
  username: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}
