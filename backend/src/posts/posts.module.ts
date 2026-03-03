import { Module } from '@nestjs/common';
import { PostsService } from './posts.service';
import { PostsController } from './posts.controller';
import { UploadService } from './upload.service';
import { PostsSchedulerService } from './posts-scheduler.service';
import { PrismaModule } from 'prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [PostsController],
  providers: [PostsService, UploadService, PostsSchedulerService],
  exports: [PostsService],
})
export class PostsModule {}
