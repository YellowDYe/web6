/*
  # Delete family_members table and all related functions

  1. Problem
    - family_members table should not exist
    - Family members are stored in customers table columns
    - Need to remove all traces of family_members table

  2. Changes
    - Drop family_members table completely
    - Drop all related functions
    - System uses customers table columns only
*/

-- Drop all related functions
DROP FUNCTION IF EXISTS create_family_members_batch(uuid, jsonb) CASCADE;
DROP FUNCTION IF EXISTS generate_family_member_id(uuid) CASCADE;
DROP FUNCTION IF EXISTS validate_family_member_limit(uuid) CASCADE;

-- Drop the family_members table
DROP TABLE IF EXISTS family_members CASCADE;
