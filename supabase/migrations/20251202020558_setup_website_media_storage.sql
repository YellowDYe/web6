/*
  # Setup Website Media Storage

  1. Storage Setup
    - Create public storage bucket 'website-media'
    - Configure policies for public read and authenticated upload
    
  2. Security
    - Allow authenticated users to upload files
    - Allow public read access to all files
    - Set reasonable file size limits
*/

-- Create storage bucket for website media
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'website-media',
  'website-media',
  true,
  10485760, -- 10MB limit
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/svg+xml', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Authenticated users can upload website media" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update website media" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete website media" ON storage.objects;
DROP POLICY IF EXISTS "Public can view website media" ON storage.objects;

-- Policy: Authenticated users can upload to website-media bucket
CREATE POLICY "Authenticated users can upload website media"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'website-media');

-- Policy: Authenticated users can update their uploads
CREATE POLICY "Authenticated users can update website media"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'website-media')
WITH CHECK (bucket_id = 'website-media');

-- Policy: Authenticated users can delete website media
CREATE POLICY "Authenticated users can delete website media"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'website-media');

-- Policy: Public can view all website media
CREATE POLICY "Public can view website media"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'website-media');