// src/app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { CacheModule } from '@nestjs/cache-manager';
import { AuthModule } from './auth/auth.module';
import { PostsModule } from './posts/posts.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { PrismaModule } from 'prisma/prisma.module';
import { HashUtil } from './common/utils/hash.util';
import { LikesModule } from './likes/likes.module';
import { CommentsModule } from './comments/comments.module';
import { UsersModule } from './users/users.module';
import { SearchModule } from './search/search.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    ScheduleModule.forRoot(),
    CacheModule.register({
      isGlobal: true,
      ttl: 60000, // 60 segundos em milissegundos
      max: 100,
    }),
    AuthModule,
    PostsModule,
    PrismaModule,
    LikesModule,
    CommentsModule,
    UsersModule,
    SearchModule,
  ],
  providers: [
    HashUtil,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
