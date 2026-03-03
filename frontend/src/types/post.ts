import type { User } from "./user";

export type Post = {
  id: string;
  title: string;
  content: string;
  author?: User;
  authorId?: string;
  createdAt?: string;
  updatedAt?: string;
};
