/*
  # Fix email configuration RLS policies

  1. Security Changes
    - Drop all existing policies on email_configuration table
    - Create simple policies allowing all authenticated users to manage email configuration
    - This provides immediate access while maintaining basic security

  2. Notes
    - Policies can be refined later to restrict to admin users only
    - All authenticated users can currently manage email settings
*/

-- Drop all existing policies on email_configuration table
DROP POLICY IF EXISTS "Users can manage email configuration" ON email_configuration;
DROP POLICY IF EXISTS "Authenticated users can select email configuration" ON email_configuration;
DROP POLICY IF EXISTS "Authenticated users can insert email configuration" ON email_configuration;
DROP POLICY IF EXISTS "Authenticated users can update email configuration" ON email_configuration;
DROP POLICY IF EXISTS "Authenticated users can delete email configuration" ON email_configuration;
DROP POLICY IF EXISTS "Admin users can select email configuration" ON email_configuration;
DROP POLICY IF EXISTS "Admin users can insert email configuration" ON email_configuration;
DROP POLICY IF EXISTS "Admin users can update email configuration" ON email_configuration;
DROP POLICY IF EXISTS "Admin users can delete email configuration" ON email_configuration;

-- Ensure RLS is enabled
ALTER TABLE email_configuration ENABLE ROW LEVEL SECURITY;

-- Create simple policies for all authenticated users
CREATE POLICY "Allow authenticated users to select email configuration"
  ON email_configuration
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to insert email configuration"
  ON email_configuration
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update email configuration"
  ON email_configuration
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to delete email configuration"
  ON email_configuration
  FOR DELETE
  TO authenticated
  USING (true);