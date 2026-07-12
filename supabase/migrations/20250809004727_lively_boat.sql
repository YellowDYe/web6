/*
  # Fix RLS policy for recipes table

  1. Security Changes
    - Update RLS policy on `recipes` table to allow all CRUD operations for authenticated users
    - Ensure authenticated users can INSERT, SELECT, UPDATE, and DELETE recipes

  This migration fixes the RLS policy violation that was preventing recipe creation.
*/

-- Drop the existing policy if it exists
DROP POLICY IF EXISTS "Users can manage recipes" ON recipes;

-- Create a comprehensive policy that allows all operations for authenticated users
CREATE POLICY "Users can manage recipes"
  ON recipes
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);