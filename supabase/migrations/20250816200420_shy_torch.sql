/*
  # Fix Email Configuration RLS Policies for Firebase Authentication

  1. Security Updates
    - Drop existing problematic RLS policies on email_configuration table
    - Create new policies that properly handle Firebase authentication
    - Allow authenticated users to manage email configuration settings
    - Ensure proper Firebase UID to app_users mapping

  2. Changes
    - Remove restrictive policies causing violations
    - Add comprehensive CRUD policies for authenticated users
    - Handle Firebase authentication integration properly
*/

-- Drop all existing policies on email_configuration table
DROP POLICY IF EXISTS "Users can manage email configuration" ON public.email_configuration;
DROP POLICY IF EXISTS "Allow authenticated users to read email config" ON public.email_configuration;
DROP POLICY IF EXISTS "Allow authenticated users to update email config" ON public.email_configuration;
DROP POLICY IF EXISTS "Allow authenticated users to insert email config" ON public.email_configuration;
DROP POLICY IF EXISTS "Allow authenticated users to delete email config" ON public.email_configuration;

-- Create a comprehensive policy that allows all operations for authenticated users
-- This handles Firebase authentication properly by checking if the user exists in app_users
CREATE POLICY "Authenticated users can manage email configuration"
  ON public.email_configuration
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM public.app_users 
      WHERE firebase_uid = auth.uid()::text
      AND is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 
      FROM public.app_users 
      WHERE firebase_uid = auth.uid()::text
      AND is_active = true
    )
  );

-- Alternative: If the above doesn't work, create separate policies for each operation
-- Uncomment these if needed:

/*
CREATE POLICY "Allow authenticated users to read email config"
  ON public.email_configuration
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM public.app_users 
      WHERE firebase_uid = auth.uid()::text
      AND is_active = true
    )
  );

CREATE POLICY "Allow authenticated users to insert email config"
  ON public.email_configuration
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 
      FROM public.app_users 
      WHERE firebase_uid = auth.uid()::text
      AND is_active = true
    )
  );

CREATE POLICY "Allow authenticated users to update email config"
  ON public.email_configuration
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM public.app_users 
      WHERE firebase_uid = auth.uid()::text
      AND is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 
      FROM public.app_users 
      WHERE firebase_uid = auth.uid()::text
      AND is_active = true
    )
  );

CREATE POLICY "Allow authenticated users to delete email config"
  ON public.email_configuration
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM public.app_users 
      WHERE firebase_uid = auth.uid()::text
      AND is_active = true
    )
  );
*/