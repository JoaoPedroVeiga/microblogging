import { PostList } from "@/components/posts/PostList";

export default function PostsPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Posts</h1>
      <PostList />
    </div>
  );
}
