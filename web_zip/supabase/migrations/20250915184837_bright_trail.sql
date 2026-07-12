/*
  # Fix Media RLS Policies

  1. Security Changes
    - Update RLS policy on `media` table to allow authenticated users to insert/manage media
    - Add storage policies for the media bucket to allow file uploads
    - Ensure proper permissions for media management

  2. Changes
    - Drop existing restrictive policy on media table
    - Create new policy allowing authenticated users full access to media
    - Add storage bucket policies for media uploads
*/

-- Enable RLS on media table (if not already enabled)
ALTER TABLE media ENABLE ROW LEVEL SECURITY;

-- Drop existing policy if it exists
DROP POLICY IF EXISTS "Users can manage media" ON media;

-- Create new policy allowing authenticated users to manage media
CREATE POLICY "Users can manage media"
  ON media
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create storage policies for media bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('media', 'media', true)
ON CONFLICT (id) DO UPDATE SET
  public = true;

-- Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload media"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'media');

-- Allow authenticated users to view media files
CREATE POLICY "Authenticated users can view media"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'media');

-- Allow authenticated users to delete media files
CREATE POLICY "Authenticated users can delete media"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'media');

-- Allow authenticated users to update media files
CREATE POLICY "Authenticated users can update media"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'media')
  WITH CHECK (bucket_id = 'media');