/*
  # Add missing recipe_image column to recipes table

  1. Schema Update
    - Add `recipe_image` column to `recipes` table
    - Set as TEXT type with default empty string
    - Make nullable to accommodate existing recipes

  2. Data Safety
    - Use IF NOT EXISTS to prevent errors if column already exists
    - Set default value for existing records
*/

-- Add recipe_image column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'recipes' AND column_name = 'recipe_image'
  ) THEN
    ALTER TABLE recipes ADD COLUMN recipe_image text DEFAULT '' NOT NULL;
  END IF;
END $$;