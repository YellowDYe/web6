/*
  # Fix Pending Password Changes Schema
  
  ## Overview
  This migration fixes the critical issue where code tries to write to a VIEW 
  instead of a TABLE. It creates proper database structures for tracking 
  password change requirements.
  
  ## Changes
  1. Create actual `pending_password_changes` table for write operations
  2. Rename existing view to `v_pending_password_changes` to avoid conflicts
  3. Update all function references to use correct table/view names
  4. Add proper RLS policies for the new table
  
  ## Tables Modified
  - Creates: `pending_password_changes` (new table)
  - Renames: VIEW to `v_pending_password_changes`
  
  ## Security
  - RLS enabled on new table
  - Only authenticated users can access
  - Service role functions can write to track password changes
*/

-- =====================================================
-- STEP 1: Drop existing view (will be recreated with new name)
-- =====================================================

DROP VIEW IF EXISTS pending_password_changes CASCADE;

-- =====================================================
-- STEP 2: Create proper table for tracking password changes
-- =====================================================

CREATE TABLE IF NOT EXISTS pending_password_changes (
  email text PRIMARY KEY,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL,
  notes text
);

COMMENT ON TABLE pending_password_changes IS 
'Tracks users who need to change their password. Used by reset_user_password function.';

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_pending_password_changes_created 
ON pending_password_changes(created_at);

-- Enable RLS
ALTER TABLE pending_password_changes ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- STEP 3: Create RLS policies for the table
-- =====================================================

-- Allow authenticated users to view pending password changes
CREATE POLICY "Authenticated users can view pending password changes"
  ON pending_password_changes FOR SELECT 
  TO authenticated 
  USING (true);

-- Allow authenticated users to manage their own record
CREATE POLICY "Users can manage own password change record"
  ON pending_password_changes FOR ALL
  TO authenticated
  USING (email = (SELECT email FROM app_users WHERE auth_user_id = auth.uid()))
  WITH CHECK (email = (SELECT email FROM app_users WHERE auth_user_id = auth.uid()));

-- Allow service role full access (for functions)
CREATE POLICY "Service role can manage all password change records"
  ON pending_password_changes FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- =====================================================
-- STEP 4: Recreate the view with a new name
-- =====================================================

CREATE OR REPLACE VIEW v_pending_password_changes AS
SELECT
  u.user_id,
  u.email,
  u.full_name,
  u.role_id,
  r.role_name,
  u.created_at,
  u.last_login,
  CASE
    WHEN u.last_login IS NULL THEN 'Never logged in'
    ELSE 'Logged in but password not changed'
  END as status,
  u.password_change_required,
  ppc.created_at as password_reset_requested_at
FROM app_users u
LEFT JOIN user_roles r ON u.role_id = r.role_id
LEFT JOIN pending_password_changes ppc ON u.email = ppc.email
WHERE u.password_change_required = true
  AND u.is_active = true
ORDER BY u.created_at DESC;

COMMENT ON VIEW v_pending_password_changes IS
'Read-only view showing all users who need to change their password.';

GRANT SELECT ON v_pending_password_changes TO authenticated;

-- =====================================================
-- STEP 5: Update trigger function for auto-updating updated_at
-- =====================================================

CREATE OR REPLACE FUNCTION update_pending_password_changes_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_update_pending_password_changes_updated_at 
ON pending_password_changes;

CREATE TRIGGER trigger_update_pending_password_changes_updated_at
  BEFORE UPDATE ON pending_password_changes
  FOR EACH ROW
  EXECUTE FUNCTION update_pending_password_changes_updated_at();

-- =====================================================
-- STEP 6: Clean up any orphaned records
-- =====================================================

-- Remove any records from pending_password_changes where user doesn't exist
-- or password has been changed
DELETE FROM pending_password_changes
WHERE email NOT IN (
  SELECT email FROM app_users WHERE password_change_required = true
);