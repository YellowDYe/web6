/*
  # Drop old create_customer_account function versions

  1. Problem
    - Multiple versions of create_customer_account exist
    - One without p_family_members parameter
    - One with p_family_members parameter
    - Database can't choose which one to use

  2. Solution
    - Drop the old version without p_family_members
    - Keep only the version with p_family_members
*/

-- Drop old version without p_family_members (if it exists)
DROP FUNCTION IF EXISTS create_customer_account(
  uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, uuid, jsonb
);
