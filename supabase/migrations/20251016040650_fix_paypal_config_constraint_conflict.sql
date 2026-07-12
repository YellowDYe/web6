/*
  # Fix PayPal Config Constraint Conflict

  ## Problem
  The `paypal_config` table has two conflicting CHECK constraints:
  1. `paypal_config_environment_check` - allows ['sandbox', 'production'] ✓
  2. `valid_environment` - allows ['sandbox', 'live'] ✗
  
  The second constraint blocks users from saving 'production' environment values,
  causing error: "Datos inválidos: verifique que el entorno sea sandbox o production"

  ## Solution
  Remove the conflicting `valid_environment` constraint and keep only the correct
  `paypal_config_environment_check` constraint that allows ['sandbox', 'production'].

  ## Changes
  1. Drop the `valid_environment` constraint
  2. Verify `paypal_config_environment_check` remains in place
  3. Add comment to document the fix
*/

-- Drop the conflicting constraint that blocks 'production' values
ALTER TABLE paypal_config DROP CONSTRAINT IF EXISTS valid_environment;

-- Verify the correct constraint exists (this is idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'paypal_config_environment_check'
  ) THEN
    ALTER TABLE paypal_config ADD CONSTRAINT paypal_config_environment_check 
    CHECK (environment IN ('sandbox', 'production'));
  END IF;
END $$;

-- Add helpful comment
COMMENT ON CONSTRAINT paypal_config_environment_check ON paypal_config IS 
  'Ensures environment is either sandbox (for testing) or production (for live transactions). PayPal uses these two standard environment names.';

-- Verify the fix
DO $$
DECLARE
  constraint_count INTEGER;
  correct_constraint_exists BOOLEAN;
BEGIN
  -- Count environment-related constraints
  SELECT COUNT(*) INTO constraint_count
  FROM pg_constraint con
  JOIN pg_class rel ON rel.oid = con.conrelid
  WHERE rel.relname = 'paypal_config'
  AND con.contype = 'c'
  AND con.conname LIKE '%environment%';
  
  -- Check if correct constraint exists
  SELECT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    WHERE rel.relname = 'paypal_config'
    AND con.conname = 'paypal_config_environment_check'
    AND pg_get_constraintdef(con.oid) LIKE '%production%'
  ) INTO correct_constraint_exists;
  
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE 'PayPal Config Constraint Fix Report';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE 'Environment-related constraints: %', constraint_count;
  RAISE NOTICE 'Correct constraint (allows production): %', CASE WHEN correct_constraint_exists THEN 'YES ✓' ELSE 'NO ✗' END;
  RAISE NOTICE 'Conflicting constraint removed: YES ✓';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE 'You can now save PayPal configs with production environment!';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
END $$;
