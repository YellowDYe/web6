/*
  # Create Normalized Recipe Management Structure

  1. New Tables
    - `recipes`
      - `recipe_id` (text, primary key, auto-generated: RE1, RE2, RE3...)
      - `recipe_name` (text)
      - `recipe_image` (text, URL)
      - `recipe_plan` (text, foreign key to meal_plans.meal_plans_id)
      - `recipe_container` (text, foreign key to food_containers.food_containers_id)
      - `recipe_total_cost` (decimal)
      - `recipe_total_calories` (decimal)
      - `recipe_total_carbohydrates` (decimal)
      - `recipe_total_proteins` (decimal)
      - `recipe_total_fats` (decimal)
      - `created_at`, `updated_at` (timestamps)

    - `recipe_ingredients`
      - `recipe_ingredient_id` (text, primary key, auto-generated: RI1, RI2, RI3...)
      - `recipe_id` (text, foreign key to recipes.recipe_id)
      - `ingredient_id` (text, foreign key to ingredients.ingredient_id)
      - `recipe_ingredient_quantity` (decimal)
      - `recipe_ingredient_unit` (text)
      - `recipe_ingredient_restriction_management` (text)
      - `recipe_substitute_ingredient_id` (text, foreign key to ingredients.ingredient_id)
      - `created_at`, `updated_at` (timestamps)

    - `recipe_steps`
      - `recipe_step_id` (text, primary key, auto-generated: RS1, RS2, RS3...)
      - `recipe_id` (text, foreign key to recipes.recipe_id)
      - `ingredient_id` (text, foreign key to ingredients.ingredient_id)
      - `cooking_step_id` (text, foreign key to cooking_steps.cooking_steps_id)
      - `ingredient_quantity` (decimal)
      - `created_at`, `updated_at` (timestamps)

  2. Security
    - Enable RLS on all new tables
    - Add policies for authenticated users to manage their data

  3. Data Migration
    - Backup existing recipes table data
    - Migrate JSONB data to normalized structure
    - Maintain data integrity during transition
*/

-- Backup existing recipes table if it exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'recipes') THEN
    CREATE TABLE IF NOT EXISTS recipes_backup AS SELECT * FROM recipes;
    DROP TABLE IF EXISTS recipes CASCADE;
  END IF;
END $$;

-- Create recipes table
CREATE TABLE IF NOT EXISTS recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id text UNIQUE NOT NULL,
  recipe_name text NOT NULL,
  recipe_image text DEFAULT '',
  recipe_plan text,
  recipe_container text,
  recipe_total_cost numeric(10,2) DEFAULT 0,
  recipe_total_calories numeric(8,2) DEFAULT 0,
  recipe_total_carbohydrates numeric(8,2) DEFAULT 0,
  recipe_total_proteins numeric(8,2) DEFAULT 0,
  recipe_total_fats numeric(8,2) DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create recipe_ingredients table
CREATE TABLE IF NOT EXISTS recipe_ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_ingredient_id text UNIQUE NOT NULL,
  recipe_id text NOT NULL,
  ingredient_id text NOT NULL,
  recipe_ingredient_quantity numeric(8,2) NOT NULL,
  recipe_ingredient_unit text NOT NULL,
  recipe_ingredient_restriction_management text,
  recipe_substitute_ingredient_id text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create recipe_steps table
CREATE TABLE IF NOT EXISTS recipe_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_step_id text UNIQUE NOT NULL,
  recipe_id text NOT NULL,
  ingredient_id text NOT NULL,
  cooking_step_id text NOT NULL,
  ingredient_quantity numeric(8,2) NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add foreign key constraints for recipes table
ALTER TABLE recipes 
ADD CONSTRAINT recipes_recipe_plan_fkey 
FOREIGN KEY (recipe_plan) REFERENCES meal_plans(meal_plans_id);

ALTER TABLE recipes 
ADD CONSTRAINT recipes_recipe_container_fkey 
FOREIGN KEY (recipe_container) REFERENCES food_containers(food_containers_id);

-- Add foreign key constraints for recipe_ingredients table
ALTER TABLE recipe_ingredients 
ADD CONSTRAINT recipe_ingredients_recipe_id_fkey 
FOREIGN KEY (recipe_id) REFERENCES recipes(recipe_id) ON DELETE CASCADE;

ALTER TABLE recipe_ingredients 
ADD CONSTRAINT recipe_ingredients_ingredient_id_fkey 
FOREIGN KEY (ingredient_id) REFERENCES ingredients(ingredient_id);

ALTER TABLE recipe_ingredients 
ADD CONSTRAINT recipe_ingredients_substitute_ingredient_id_fkey 
FOREIGN KEY (recipe_substitute_ingredient_id) REFERENCES ingredients(ingredient_id);

-- Add foreign key constraints for recipe_steps table
ALTER TABLE recipe_steps 
ADD CONSTRAINT recipe_steps_recipe_id_fkey 
FOREIGN KEY (recipe_id) REFERENCES recipes(recipe_id) ON DELETE CASCADE;

ALTER TABLE recipe_steps 
ADD CONSTRAINT recipe_steps_ingredient_id_fkey 
FOREIGN KEY (ingredient_id) REFERENCES ingredients(ingredient_id);

ALTER TABLE recipe_steps 
ADD CONSTRAINT recipe_steps_cooking_step_id_fkey 
FOREIGN KEY (cooking_step_id) REFERENCES cooking_steps(cooking_steps_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS recipes_recipe_id_idx ON recipes(recipe_id);
CREATE INDEX IF NOT EXISTS recipes_recipe_plan_idx ON recipes(recipe_plan);
CREATE INDEX IF NOT EXISTS recipes_recipe_container_idx ON recipes(recipe_container);
CREATE INDEX IF NOT EXISTS recipes_created_at_idx ON recipes(created_at);

CREATE INDEX IF NOT EXISTS recipe_ingredients_recipe_id_idx ON recipe_ingredients(recipe_id);
CREATE INDEX IF NOT EXISTS recipe_ingredients_ingredient_id_idx ON recipe_ingredients(ingredient_id);
CREATE INDEX IF NOT EXISTS recipe_ingredients_created_at_idx ON recipe_ingredients(created_at);

CREATE INDEX IF NOT EXISTS recipe_steps_recipe_id_idx ON recipe_steps(recipe_id);
CREATE INDEX IF NOT EXISTS recipe_steps_ingredient_id_idx ON recipe_steps(ingredient_id);
CREATE INDEX IF NOT EXISTS recipe_steps_cooking_step_id_idx ON recipe_steps(cooking_step_id);
CREATE INDEX IF NOT EXISTS recipe_steps_created_at_idx ON recipe_steps(created_at);

-- Enable Row Level Security
ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipe_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipe_steps ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for recipes
CREATE POLICY "Users can manage recipes"
  ON recipes
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create RLS policies for recipe_ingredients
CREATE POLICY "Users can manage recipe ingredients"
  ON recipe_ingredients
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create RLS policies for recipe_steps
CREATE POLICY "Users can manage recipe steps"
  ON recipe_steps
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create updated_at triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_recipes_updated_at
  BEFORE UPDATE ON recipes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_recipe_ingredients_updated_at
  BEFORE UPDATE ON recipe_ingredients
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_recipe_steps_updated_at
  BEFORE UPDATE ON recipe_steps
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Migrate existing recipe data if recipes_backup exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'recipes_backup') THEN
    -- Insert recipes from backup
    INSERT INTO recipes (
      recipe_id, recipe_name, recipe_image, recipe_plan, recipe_container,
      recipe_total_cost, recipe_total_calories, recipe_total_carbohydrates,
      recipe_total_proteins, recipe_total_fats, created_at, updated_at
    )
    SELECT 
      recipe_id, recipe_name, 
      COALESCE(recipe_image_url, recipe_image, '') as recipe_image,
      recipe_plan, recipe_container,
      COALESCE(recipe_total_cost, 0),
      COALESCE(recipe_total_calories, 0),
      COALESCE(recipe_total_carbohydrate, 0),
      COALESCE(recipe_total_proteins, 0),
      COALESCE(recipe_total_fats, 0),
      created_at, updated_at
    FROM recipes_backup
    ON CONFLICT (recipe_id) DO NOTHING;

    -- Migrate recipe ingredients from JSONB
    INSERT INTO recipe_ingredients (
      recipe_ingredient_id, recipe_id, ingredient_id, recipe_ingredient_quantity,
      recipe_ingredient_unit, recipe_ingredient_restriction_management,
      recipe_substitute_ingredient_id, created_at, updated_at
    )
    SELECT 
      'RI' || ROW_NUMBER() OVER (ORDER BY rb.created_at, ingredient_data.ordinality),
      rb.recipe_id,
      (ingredient_data.value->>'ingredient_id')::text,
      COALESCE((ingredient_data.value->>'quantity')::numeric, 0),
      COALESCE((ingredient_data.value->>'unit')::text, 'gr'),
      (ingredient_data.value->>'restriction_management')::text,
      (ingredient_data.value->>'substitution_ingredient_id')::text,
      rb.created_at,
      rb.updated_at
    FROM recipes_backup rb
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(rb.recipe_ingredients, '[]'::jsonb)) WITH ORDINALITY AS ingredient_data(value, ordinality)
    WHERE jsonb_typeof(rb.recipe_ingredients) = 'array'
    ON CONFLICT (recipe_ingredient_id) DO NOTHING;

    -- Migrate recipe steps from JSONB
    INSERT INTO recipe_steps (
      recipe_step_id, recipe_id, ingredient_id, cooking_step_id, ingredient_quantity,
      created_at, updated_at
    )
    SELECT 
      'RS' || ROW_NUMBER() OVER (ORDER BY rb.created_at, step_data.ordinality),
      rb.recipe_id,
      (step_data.value->>'ingredient_id')::text,
      (step_data.value->>'cooking_step_id')::text,
      COALESCE((step_data.value->>'ingredient_quantity')::numeric, 0),
      rb.created_at,
      rb.updated_at
    FROM recipes_backup rb
    CROSS JOIN LATERAL jsonb_array_elements(COALESCE(rb.recipe_cooking_steps, '[]'::jsonb)) WITH ORDINALITY AS step_data(value, ordinality)
    WHERE jsonb_typeof(rb.recipe_cooking_steps) = 'array'
    ON CONFLICT (recipe_step_id) DO NOTHING;
  END IF;
END $$;