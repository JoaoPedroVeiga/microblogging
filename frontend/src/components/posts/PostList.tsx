"use client";

import { usePosts } from "@/hooks/usePosts";
import { PostCard } from "./PostCard";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

export function PostList() {
  const { posts, loading, error } = usePosts();

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <p className="text-red-600 dark:text-red-400">Erro ao carregar posts.</p>
    );
  }

  if (!posts?.length) {
    return <p className="text-gray-600 dark:text-gray-400">Nenhum post ainda.</p>;
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
}
