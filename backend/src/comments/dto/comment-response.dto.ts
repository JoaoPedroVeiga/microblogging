import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';

class CommentAuthorDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  username: string;

  @ApiProperty()
  name: string | null;

  @ApiProperty()
  avatar: string | null;

  @ApiProperty({ enum: UserRole })
  role: UserRole;
}

export class CommentResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  content: string;

  @ApiProperty()
  author: CommentAuthorDto;

  @ApiProperty()
  postId: string;

  @ApiProperty({ required: false })
  parentId?: string;

  @ApiProperty({ type: [CommentResponseDto], required: false })
  replies?: CommentResponseDto[];

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
