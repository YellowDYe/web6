/*
  # Fix RLS policies for email_configuration table

  1. Security Changes
    - Drop existing restrictive policies that are blocking operations
    - Create new policies that allow authenticated users to manage email configuration
    - Ensure all CRUD operations are permitted for authenticated users

  This migration fixes the "new row violates row-level security policy" error
  by ensuring authenticated users can insert, update, select, and delete email configuration records.
*/

-- Drop existing policies that might be too restrictive
DROP POLICY IF EXISTS "Allow authenticated users to select email configuration" ON email_configuration;
DROP POLICY IF EXISTS "Allow authenticated users to insert email configuration" ON email_configuration;
DROP POLICY IF EXISTS "Allow authenticated users to update email configuration" ON email_configuration;
DROP POLICY IF EXISTS "Allow authenticated users to delete email configuration" ON email_configuration;

-- Ensure RLS is enabled
ALTER TABLE email_configuration ENABLE ROW LEVEL SECURITY;

-- Create comprehensive policies for authenticated users
CREATE POLICY "Authenticated users can select email configuration"
  ON email_configuration
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert email configuration"
  ON email_configuration
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update email configuration"
  ON email_configuration
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete email configuration"
  ON email_configuration
  FOR DELETE
  TO authenticated
  USING (true);