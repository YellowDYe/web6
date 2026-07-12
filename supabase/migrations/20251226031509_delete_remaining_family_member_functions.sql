/*
  # Delete remaining family_member functions

  1. Problem
    - Two functions still exist: generate_family_member_id and validate_family_member_limit
    - These should not exist

  2. Changes
    - Drop all remaining family_member functions
*/

-- Drop remaining functions with all possible signatures
DROP FUNCTION IF EXISTS generate_family_member_id CASCADE;
DROP FUNCTION IF EXISTS validate_family_member_limit CASCADE;
DROP FUNCTION IF EXISTS generate_family_member_id(uuid) CASCADE;
DROP FUNCTION IF EXISTS validate_family_member_limit(uuid) CASCADE;
