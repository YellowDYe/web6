/*
  # Fix storage bucket listing policies for media and website-media

  ## Problem
  Public buckets `media` and `website-media` have broad SELECT policies that
  allow authenticated users to list ALL files. Public buckets only need listing
  restricted to admin/staff — customers and anonymous users access objects
  directly via their public URL and do not need to enumerate bucket contents.

  ## Changes
  - Drop the two overly-broad listing policies
  - Recreate them restricted to app_users (admin/staff) only

  ## Security
  - Anonymous and customer sessions can still access individual public object
    URLs (that is the nature of a public bucket) but cannot list/enumerate files
  - Only admin/staff (app_users members) can list bucket contents
*/

-- Drop the broad listing policies
DROP POLICY IF EXISTS "Authenticated users can list media files" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can list website media files" ON storage.objects;

-- Recreate: only app_users (admin/staff) may list
CREATE POLICY "App users can list media files"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'media'
    AND EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = auth.uid()
        AND app_users.is_active = true
    )
  );

CREATE POLICY "App users can list website media files"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'website-media'
    AND EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = auth.uid()
        AND app_users.is_active = true
    )
  );
