import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PostsService } from './posts.service';

@Injectable()
export class PostsSchedulerService {
  private readonly logger = new Logger(PostsSchedulerService.name);

  constructor(private readonly postsService: PostsService) {}

  @Cron(CronExpression.EVERY_HOUR)
  async handleExpiredPosts() {
    this.logger.log('Iniciando verificação de posts expirados...');

    try {
      const result = await this.postsService.markExpiredPosts();
      this.logger.log(result.message);
    } catch (error) {
      this.logger.error('Erro ao processar posts expirados:', error);
    }
  }

  // Job manual para testar
  async runManually() {
    return this.handleExpiredPosts();
  }
}
