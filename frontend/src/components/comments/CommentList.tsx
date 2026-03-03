"use client";

import { useComments } from "@/hooks/useComments";
import type { Comment } from "@/types/comment";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

type CommentListProps = {
  postId: string;
};

function CommentItem({ comment }: { comment: Comment }) {
  return (
    <div className="border-b border-gray-200 dark:border-gray-800 py-3 last:border-0">
      <p className="font-medium text-sm text-gray-600 dark:text-gray-400">
        {comment.author?.name ?? "Anônimo"}
      </p>
      <p className="mt-1">{comment.content}</p>
    </div>
  );
}

export function CommentList({ postId }: CommentListProps) {
  const { comments, loading, error } = useComments(postId);

  if (loading) {
    return (
      <div className="flex justify-center py-4">
        <LoadingSpinner className="size-6" />
      </div>
    );
  }

  if (error) {
    return (
      <p className="text-red-600 dark:text-red-400 text-sm">
        Erro ao carregar comentários.
      </p>
    );
  }

  if (!comments?.length) {
    return (
      <p className="text-gray-600 dark:text-gray-400 text-sm">
        Nenhum comentário ainda.
      </p>
    );
  }

  return (
    <div className="space-y-0">
      {comments.map((comment) => (
        <CommentItem key={comment.id} comment={comment} />
      ))}
    </div>
  );
}
