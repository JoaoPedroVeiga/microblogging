"use client";

import { useState, useEffect } from "react";
import type { Comment } from "@/types/comment";
import api from "@/lib/api";

export function useComments(postId: string) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!postId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .get<Comment[]>(`/posts/${postId}/comments`)
      .then((res) => {
        if (!cancelled) setComments(Array.isArray(res.data) ? res.data : []);
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e instanceof Error ? e : new Error(String(e)));
          setComments([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [postId]);

  return { comments, loading, error };
}
