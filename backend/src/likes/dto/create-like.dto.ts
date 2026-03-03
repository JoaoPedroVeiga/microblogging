// src/likes/dto/create-like.dto.ts
import { IsNotEmpty } from 'class-validator';

export class CreateLikeDto {
  @IsNotEmpty()
  postId: string;
}

// src/likes/dto/like-response.dto.ts
export class LikeResponseDto {
  liked: boolean;
  postLikesCount: number;
  authorTotalLikes: number;
}
