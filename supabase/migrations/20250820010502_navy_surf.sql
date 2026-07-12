/*
  # Fix Foreign Key Constraint Type Mismatch

  1. Problem Resolution
    - Remove the problematic foreign key constraint
    - Ensure both columns are text type
    - Recreate the foreign key constraint properly
    
  2. Tables Affected
    - `user_invitations` table (invited_by column)
    - `app_users` table (user_id column)
    
  3. Security
    - Maintain referential integrity
    - Ensure proper data type consistency
*/

-- Step 1: Drop the existing foreign key constraint
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'user_invitations_invited_by_fkey' 
    AND table_name = 'user_invitations'
  ) THEN
    ALTER TABLE user_invitations DROP CONSTRAINT user_invitations_invited_by_fkey;
  END IF;
END $$;

-- Step 2: Ensure both columns are text type
DO $$
BEGIN
  -- Ensure app_users.user_id is text
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'app_users' AND column_name = 'user_id' AND data_type != 'text'
  ) THEN
    ALTER TABLE app_users ALTER COLUMN user_id TYPE text;
  END IF;
  
  -- Ensure user_invitations.invited_by is text
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_invitations' AND column_name = 'invited_by' AND data_type != 'text'
  ) THEN
    ALTER TABLE user_invitations ALTER COLUMN invited_by TYPE text;
  END IF;
END $$;

-- Step 3: Recreate the foreign key constraint with proper types
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'user_invitations_invited_by_fkey' 
    AND table_name = 'user_invitations'
  ) THEN
    ALTER TABLE user_invitations 
    ADD CONSTRAINT user_invitations_invited_by_fkey 
    FOREIGN KEY (invited_by) REFERENCES app_users(user_id);
  END IF;
END $$;

-- Step 4: Verify the constraint is working properly
DO $$
BEGIN
  -- Test that the constraint exists and is valid
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.referential_constraints 
    WHERE constraint_name = 'user_invitations_invited_by_fkey'
  ) THEN
    RAISE EXCEPTION 'Foreign key constraint was not created properly';
  END IF;
END $$;