import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';
import { CommentsPaginationDto } from './dto/comments-pagination.dto';
import { CommentResponseDto } from './dto/comment-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Public } from '../auth/decorators/public.decorator';
import { UserPayload } from 'src/shared/interfaces/user-payload.interface';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';

@ApiTags('comments')
@Controller('comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Post('posts/:postId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Criar um novo comentário em um post' })
  @ApiParam({ name: 'postId', description: 'ID do post' })
  @ApiResponse({
    status: 201,
    description: 'Comentário criado com sucesso',
    type: CommentResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Dados inválidos' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  @ApiResponse({ status: 404, description: 'Post não encontrado' })
  async create(
    @Param('postId') postId: string,
    @Body() createCommentDto: CreateCommentDto,
    @CurrentUser() user: UserPayload, // ← Mude para CurrentUser
  ) {
    console.log('Usuário no comments controller:', user); // Debug
    return this.commentsService.create(postId, createCommentDto, user.id);
  }

  @Get('posts/:postId')
  @Public()
  @ApiOperation({ summary: 'Listar comentários de um post com paginação' })
  @ApiParam({ name: 'postId', description: 'ID do post' })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Número da página',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Itens por página',
  })
  @ApiQuery({
    name: 'order',
    required: false,
    enum: ['asc', 'desc'],
    description: 'Ordenação por data',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de comentários',
  })
  @ApiResponse({ status: 404, description: 'Post não encontrado' })
  async findAllByPost(
    @Param('postId') postId: string,
    @Query() paginationDto: CommentsPaginationDto,
  ) {
    return this.commentsService.findAllByPost(postId, paginationDto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar comentários do usuário autenticado' })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Número da página',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Itens por página',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de comentários do usuário',
  })
  async getUserComments(
    @Request() req,
    @Query() paginationDto: CommentsPaginationDto,
  ) {
    return this.commentsService.getUserComments(req.user.id, paginationDto);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Buscar um comentário específico' })
  @ApiParam({ name: 'id', description: 'ID do comentário' })
  @ApiResponse({
    status: 200,
    description: 'Comentário encontrado',
    type: CommentResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Comentário não encontrado' })
  async findOne(@Param('id') id: string) {
    return this.commentsService.findOne(id);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualizar um comentário' })
  @ApiParam({ name: 'id', description: 'ID do comentário' })
  @ApiResponse({
    status: 200,
    description: 'Comentário atualizado',
    type: CommentResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  @ApiResponse({ status: 403, description: 'Permissão negada' })
  @ApiResponse({ status: 404, description: 'Comentário não encontrado' })
  async update(
    @Param('id') id: string,
    @Body() updateCommentDto: UpdateCommentDto,
    @Request() req,
  ) {
    return this.commentsService.update(id, updateCommentDto, req.user);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Excluir um comentário' })
  @ApiParam({ name: 'id', description: 'ID do comentário' })
  @ApiResponse({ status: 204, description: 'Comentário excluído' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  @ApiResponse({ status: 403, description: 'Permissão negada' })
  @ApiResponse({ status: 404, description: 'Comentário não encontrado' })
  async remove(@Param('id') id: string, @Request() req) {
    const result = await this.commentsService.remove(id, req.user);
    return result;
  }
}
