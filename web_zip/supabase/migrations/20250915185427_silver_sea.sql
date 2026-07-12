/*
  # Temporarily disable RLS on media table

  1. Changes
    - Disable Row Level Security on media table to allow uploads without authentication
    - Keep existing policies but make them inactive by disabling RLS
    - This is a temporary fix until proper authentication is implemented

  2. Security Note
    - This removes security restrictions on media uploads
    - Should be re-enabled once authentication system is in place
*/

-- Disable RLS on media table to allow uploads without authentication
ALTER TABLE media DISABLE ROW LEVEL SECURITY;

-- Also ensure storage policies allow public access
INSERT INTO storage.policies (id, bucket_id, name, definition, check, command)
VALUES (
  'allow_public_uploads',
  'media',
  'Allow public uploads to media bucket',
  'true',
  'true',
  'INSERT'
) ON CONFLICT (id) DO UPDATE SET
  definition = 'true',
  check = 'true';

INSERT INTO storage.policies (id, bucket_id, name, definition, check, command)
VALUES (
  'allow_public_select',
  'media',
  'Allow public access to media files',
  'true',
  'true',
  'SELECT'
) ON CONFLICT (id) DO UPDATE SET
  definition = 'true',
  check = 'true';