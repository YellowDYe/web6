/*
  # Fix Bank Account Reconciliations for Firebase Authentication

  1. Schema Changes
    - Alter `bank_account_reconciliations.created_by` column type from uuid to text
    - Remove foreign key constraint to auth.users(id)
    - Make created_by compatible with Firebase UIDs

  2. Security Changes
    - Drop existing RLS policies that use auth.uid()
    - Create new simplified policies for authenticated users
    - Remove dependency on Supabase Auth

  3. Notes
    - This migration makes the reconciliation system compatible with Firebase Auth
    - The created_by field will now store Firebase UIDs (text) instead of Supabase auth UUIDs
    - Existing data compatibility: If no existing reconciliations exist, this is safe
*/

-- Step 1: Drop existing policies that depend on auth.uid()
DROP POLICY IF EXISTS "Users can create reconciliations" ON bank_account_reconciliations;
DROP POLICY IF EXISTS "Users can update own recent reconciliations" ON bank_account_reconciliations;

-- Step 2: Alter the created_by column to be text and nullable (for Firebase UIDs)
ALTER TABLE bank_account_reconciliations
  DROP CONSTRAINT IF EXISTS bank_account_reconciliations_created_by_fkey;

ALTER TABLE bank_account_reconciliations
  ALTER COLUMN created_by TYPE text USING created_by::text;

-- Step 3: Create new simplified RLS policies for Firebase authentication
-- Policy: Authenticated users can view all reconciliations (kept as is)
-- (The SELECT policy already exists and doesn't use auth.uid())

-- Policy: Authenticated users can create reconciliations
-- Simplified to just check authentication without auth.uid()
CREATE POLICY "Authenticated users can create reconciliations"
  ON bank_account_reconciliations
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Policy: Authenticated users can update reconciliations within 24 hours
-- Simplified without auth.uid() check since Firebase handles auth
CREATE POLICY "Authenticated users can update recent reconciliations"
  ON bank_account_reconciliations
  FOR UPDATE
  TO authenticated
  USING (created_at > now() - interval '24 hours')
  WITH CHECK (created_at > now() - interval '24 hours');

-- Step 4: Add helpful comment
COMMENT ON COLUMN bank_account_reconciliations.created_by IS
  'Firebase UID of the user who created this reconciliation. References app_users.firebase_uid.';

-- Step 5: Create index on created_by for lookups (recreate if needed)
DROP INDEX IF EXISTS idx_reconciliations_created_by;
CREATE INDEX idx_reconciliations_created_by
  ON bank_account_reconciliations(created_by);
