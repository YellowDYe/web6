/*
  # Create Blog Posts Table (safe re-run)

  ## Summary
  Creates the blog_posts table with full RLS policies for the blog system.

  ## New Tables
  - `blog_posts` - stores all blog posts with title, slug, body (HTML), tags, SEO fields, and status

  ## Security
  - Public SELECT for published posts
  - Authenticated full CRUD for admin staff
*/

CREATE TABLE IF NOT EXISTS blog_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL DEFAULT '',
  summary text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  cover_image_url text NOT NULL DEFAULT '',
  author text NOT NULL DEFAULT '',
  tags text[] NOT NULL DEFAULT '{}',
  meta_title text NOT NULL DEFAULT '',
  meta_description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS blog_posts_slug_idx ON blog_posts (slug);
CREATE INDEX IF NOT EXISTS blog_posts_status_published_at_idx ON blog_posts (status, published_at DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS blog_posts_tags_idx ON blog_posts USING GIN (tags);

ALTER TABLE blog_posts ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'blog_posts' AND policyname = 'Public can read published blog posts'
  ) THEN
    CREATE POLICY "Public can read published blog posts"
      ON blog_posts FOR SELECT
      TO anon, authenticated
      USING (status = 'published');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'blog_posts' AND policyname = 'Authenticated users can insert blog posts'
  ) THEN
    CREATE POLICY "Authenticated users can insert blog posts"
      ON blog_posts FOR INSERT
      TO authenticated
      WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'blog_posts' AND policyname = 'Authenticated users can update blog posts'
  ) THEN
    CREATE POLICY "Authenticated users can update blog posts"
      ON blog_posts FOR UPDATE
      TO authenticated
      USING (true)
      WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'blog_posts' AND policyname = 'Authenticated users can delete blog posts'
  ) THEN
    CREATE POLICY "Authenticated users can delete blog posts"
      ON blog_posts FOR DELETE
      TO authenticated
      USING (true);
  END IF;
END $$;
