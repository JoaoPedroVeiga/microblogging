"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

type CommentFormProps = {
  postId: string;
  onSubmit?: (content: string) => void;
};

export function CommentForm({ postId, onSubmit }: CommentFormProps) {
  const [content, setContent] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    onSubmit?.(content);
    setContent("");
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4">
      <textarea
        placeholder="Escreva um comentário..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 min-h-[80px]"
      />
      <Button type="submit" className="mt-2">
        Comentar
      </Button>
    </form>
  );
}
