/*
  # Fix Media Authentication and RLS Policies

  1. Security Updates
    - Disable RLS temporarily on media table to allow uploads
    - Create proper storage policies for media bucket
    - Set up authentication-based policies

  2. Storage Configuration
    - Configure media bucket for public access
    - Set up proper upload/download policies
*/

-- Temporarily disable RLS on media table to allow uploads
ALTER TABLE media DISABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can manage media" ON media;
DROP POLICY IF EXISTS "Public can view media" ON media;

-- Create new policies for media table
CREATE POLICY "Allow authenticated uploads" ON media
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated to view media" ON media
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated to delete media" ON media
  FOR DELETE TO authenticated
  USING (true);

-- Re-enable RLS
ALTER TABLE media ENABLE ROW LEVEL SECURITY;

-- Storage policies for media bucket
INSERT INTO storage.buckets (id, name, public) 
VALUES ('media', 'media', true) 
ON CONFLICT (id) DO UPDATE SET public = true;

-- Drop existing storage policies
DROP POLICY IF EXISTS "Allow authenticated uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated to view media files" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated to delete media files" ON storage.objects;

-- Create storage policies
CREATE POLICY "Allow authenticated uploads" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'media');

CREATE POLICY "Allow public to view media files" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'media');

CREATE POLICY "Allow authenticated to delete media files" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'media');