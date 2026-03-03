-- Add likesCount column to posts table
ALTER TABLE "posts" ADD COLUMN "likesCount" INTEGER NOT NULL DEFAULT 0;
COMMENT ON COLUMN "posts"."likesCount" IS 'Number of likes on the post';
