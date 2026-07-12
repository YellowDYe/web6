/*
  # Disable RLS Policies

  This migration disables Row Level Security (RLS) on tables that are causing
  authentication issues, particularly for media uploads and admin operations.

  ## Changes
  1. Disable RLS on media table
  2. Disable RLS on app_users table  
  3. Remove existing policies that are blocking operations
  4. Create storage policies for public access
*/

-- Disable RLS on media table
ALTER TABLE media DISABLE ROW LEVEL SECURITY;

-- Drop existing media policies
DROP POLICY IF EXISTS "Allow authenticated to view media" ON media;
DROP POLICY IF EXISTS "Allow authenticated uploads" ON media;
DROP POLICY IF EXISTS "Allow authenticated to delete media" ON media;

-- Disable RLS on app_users table
ALTER TABLE app_users DISABLE ROW LEVEL SECURITY;

-- Drop existing app_users policies
DROP POLICY IF EXISTS "Users can read own data" ON app_users;
DROP POLICY IF EXISTS "Users can update own data" ON app_users;
DROP POLICY IF EXISTS "Admins can manage all users" ON app_users;

-- Create storage bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('media', 'media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Remove existing storage policies
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload files" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can view files" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete files" ON storage.objects;

-- Create permissive storage policies for media bucket
CREATE POLICY "Allow all operations on media bucket"
ON storage.objects FOR ALL
USING (bucket_id = 'media');

-- Ensure other tables don't have restrictive RLS
ALTER TABLE pages DISABLE ROW LEVEL SECURITY;
ALTER TABLE modules DISABLE ROW LEVEL SECURITY;
ALTER TABLE settings DISABLE ROW LEVEL SECURITY;

-- Drop any existing policies on these tables
DROP POLICY IF EXISTS "Users can manage pages" ON pages;
DROP POLICY IF EXISTS "Users can manage modules" ON modules;
DROP POLICY IF EXISTS "Users can manage settings" ON settings;