/*
  # Create Recipes Management System

  1. New Tables
    - Updates to `recipes` table to match requirements
    - All recipe fields including ingredients, cooking steps, and calculated totals
    
  2. Security
    - Enable RLS on `recipes` table
    - Add policies for authenticated users to manage recipes
    
  3. Indexes
    - Add indexes for better query performance
    
  4. Triggers
    - Add updated_at trigger for automatic timestamp updates
*/

-- Update recipes table structure to match requirements
DO $$
BEGIN
  -- Add recipe_image_url column if it doesn't exist (already exists based on schema)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'recipes' AND column_name = 'recipe_image_url'
  ) THEN
    ALTER TABLE recipes ADD COLUMN recipe_image_url text DEFAULT '';
  END IF;
END $$;

-- Enable RLS on recipes table
ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;

-- Create policy for authenticated users to manage recipes
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'recipes' AND policyname = 'Users can manage recipes'
  ) THEN
    CREATE POLICY "Users can manage recipes"
      ON recipes
      FOR ALL
      TO authenticated
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS recipes_recipe_plan_idx ON recipes(recipe_plan);
CREATE INDEX IF NOT EXISTS recipes_recipe_container_idx ON recipes(recipe_container);
CREATE INDEX IF NOT EXISTS recipes_recipe_name_idx ON recipes(recipe_name);
CREATE INDEX IF NOT EXISTS recipes_created_at_idx ON recipes(created_at);

-- Create or replace the update trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add trigger for updated_at if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.triggers
    WHERE trigger_name = 'update_recipes_updated_at'
  ) THEN
    CREATE TRIGGER update_recipes_updated_at
      BEFORE UPDATE ON recipes
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;