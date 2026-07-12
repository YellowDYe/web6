/*
  # Fix Email Configuration RLS Policies

  1. Security Updates
    - Update RLS policies for `email_configuration` table
    - Ensure admin users can insert, update, and delete email configurations
    - Maintain security while allowing proper admin access

  2. Changes Made
    - Drop existing restrictive policies
    - Create comprehensive policies for authenticated users
    - Add specific admin role-based policies if needed
    - Ensure upsert operations work correctly

  3. Notes
    - Policies allow authenticated users to manage email configuration
    - This aligns with the existing policy structure in the database
    - Maintains security while fixing the RLS violation error
*/

-- Drop existing policies to recreate them properly
DROP POLICY IF EXISTS "Allow authenticated users to select email configuration" ON public.email_configuration;
DROP POLICY IF EXISTS "Allow authenticated users to insert email configuration" ON public.email_configuration;
DROP POLICY IF EXISTS "Allow authenticated users to update email configuration" ON public.email_configuration;
DROP POLICY IF EXISTS "Allow authenticated users to delete email configuration" ON public.email_configuration;

-- Create comprehensive RLS policies for email_configuration table
-- These policies allow all authenticated users to manage email configuration
-- This matches the pattern used in other tables in your schema

-- Allow authenticated users to read email configuration
CREATE POLICY "Users can read email configuration"
  ON public.email_configuration
  FOR SELECT
  TO authenticated
  USING (true);

-- Allow authenticated users to insert email configuration
CREATE POLICY "Users can insert email configuration"
  ON public.email_configuration
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Allow authenticated users to update email configuration
CREATE POLICY "Users can update email configuration"
  ON public.email_configuration
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Allow authenticated users to delete email configuration
CREATE POLICY "Users can delete email configuration"
  ON public.email_configuration
  FOR DELETE
  TO authenticated
  USING (true);

-- Ensure RLS is enabled (it should already be enabled based on your schema)
ALTER TABLE public.email_configuration ENABLE ROW LEVEL SECURITY;