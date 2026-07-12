/*
  # Fix RLS policies for email_configuration table

  1. Security Updates
    - Drop existing policies that may be misconfigured
    - Create new comprehensive RLS policies for email_configuration table
    - Allow authenticated users to manage email configuration settings
    - Ensure proper access control for administrative functions

  2. Policy Details
    - SELECT: Allow authenticated users to read email configurations
    - INSERT: Allow authenticated users to create new email configurations
    - UPDATE: Allow authenticated users to update existing email configurations
    - DELETE: Allow authenticated users to delete email configurations (if needed)
*/

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can manage email configuration" ON email_configuration;

-- Ensure RLS is enabled
ALTER TABLE email_configuration ENABLE ROW LEVEL SECURITY;

-- Create comprehensive policies for email_configuration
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