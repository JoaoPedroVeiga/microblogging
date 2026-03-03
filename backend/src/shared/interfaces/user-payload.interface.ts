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

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  user: {
    id: string;
    email: string;
    username: string;
    name: string | null;
    bio: string | null;
    avatar: string | null;
    role: UserRole;
    totalLikes: number;
  };
  accessToken: string;
  refreshToken: string;
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
}

export interface ProfileResponse {
  id: string;
  email: string;
  username: string;
  name: string | null;
  bio: string | null;
  avatar: string | null;
  role: UserRole;
  totalLikes: number;
  createdAt: Date;
  lastLogin: Date | null;
  _count: {
    posts: number;
    comments: number;
    likes: number;
  };
}
