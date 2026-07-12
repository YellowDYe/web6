/*
  # Add image column to recipes table

  1. Schema Changes
    - Add `image` column to `recipes` table
    - Column type: TEXT (for storing image URLs or file paths)
    - Default value: empty string
    - Nullable: true (optional field)

  2. Notes
    - This column will store image URLs or file paths for recipe images
    - Supports the image upload functionality in the recipe form
    - Backward compatible with existing recipes
*/

-- Add image column to recipes table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'recipes' AND column_name = 'image'
  ) THEN
    ALTER TABLE recipes ADD COLUMN image TEXT DEFAULT '';
  END IF;
END $$;