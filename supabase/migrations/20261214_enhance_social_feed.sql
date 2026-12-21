-- Migration: Enhance Social Feed for LinkedIn + Instagram Ranking & Features
-- Adds post visibility, reposts, bookmarks, view impressions, and performance indexes

DO $$ BEGIN
  CREATE TYPE post_visibility AS ENUM ('public', 'connections', 'group');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

ALTER TABLE posts
  ADD COLUMN IF NOT EXISTS visibility post_visibility NOT NULL DEFAULT 'public',
  ADD COLUMN IF NOT EXISTS repost_of_id UUID REFERENCES posts(id) ON DELETE SET NULL;

-- Bookmarks / Saves (high-intent Instagram & LinkedIn signal)
CREATE TABLE IF NOT EXISTS post_bookmarks (
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  PRIMARY KEY (post_id, user_id)
);

-- Views / Impressions (enables engagement rate & already-seen demotion)
CREATE TABLE IF NOT EXISTS post_views (
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  view_count INTEGER NOT NULL DEFAULT 1,
  first_viewed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  last_viewed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  PRIMARY KEY (post_id, user_id)
);

-- Composite & partial indexes for fast feed candidate retrieval
CREATE INDEX IF NOT EXISTS idx_posts_active_vis_created
  ON posts (visibility, created_at DESC, id DESC)
  WHERE is_deleted = FALSE;

CREATE INDEX IF NOT EXISTS idx_posts_author_active_created
  ON posts (author_id, created_at DESC)
  WHERE is_deleted = FALSE;

CREATE INDEX IF NOT EXISTS idx_posts_repost_of_id
  ON posts (repost_of_id)
  WHERE repost_of_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_post_bookmarks_user_created
  ON post_bookmarks (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_post_views_user_last_viewed
  ON post_views (user_id, last_viewed_at DESC);

CREATE INDEX IF NOT EXISTS idx_post_hashtags_lower_tag
  ON post_hashtags (LOWER(tag), post_id);

-- Enable RLS on new tables
ALTER TABLE post_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_views ENABLE ROW LEVEL SECURITY;

-- Updated RLS policy for posts: allow reading public non-deleted posts
DROP POLICY IF EXISTS "Users can read public posts" ON posts;
CREATE POLICY "Users can read public posts"
  ON posts FOR SELECT
  TO authenticated
  USING (
    is_deleted = FALSE
    AND visibility = 'public'
  );

-- RLS policies for post_bookmarks
DROP POLICY IF EXISTS "Users can read own bookmarks" ON post_bookmarks;
CREATE POLICY "Users can read own bookmarks"
  ON post_bookmarks FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own bookmarks" ON post_bookmarks;
CREATE POLICY "Users can insert own bookmarks"
  ON post_bookmarks FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own bookmarks" ON post_bookmarks;
CREATE POLICY "Users can delete own bookmarks"
  ON post_bookmarks FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- RLS policies for post_views
DROP POLICY IF EXISTS "Users can read own views" ON post_views;
CREATE POLICY "Users can read own views"
  ON post_views FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own views" ON post_views;
CREATE POLICY "Users can insert own views"
  ON post_views FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own views" ON post_views;
CREATE POLICY "Users can update own views"
  ON post_views FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);
