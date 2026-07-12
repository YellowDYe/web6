/*
  # Create menu_recipes table to replace weekly_menu_plans
  
  ## Overview
  Instead of modifying weekly_menus (which has FK dependencies), create a new
  table called menu_recipes that stores recipe assignments in a wide format.
  Each row represents one menu + meal_plan combination with all recipe assignments.
  
  ## New Table: menu_recipes
  - Stores recipe assignments per menu and meal plan
  - One row per menu_id + meal_plan_id combination
  - 25 recipe_id columns (5 days × 5 meal types)
  - Replaces the weekly_menu_plans junction table
  
  ## Structure
  - menu_id (references weekly_menus.menu_id)
  - meal_plan_id (references meal_plans.meal_plans_id)
  - 25 nullable recipe_id columns for each day/meal combination
  - Unique constraint on (menu_id, meal_plan_id)
  
  ## Migration Strategy
  1. Create the new table structure
  2. Migrate data from weekly_menu_plans (next migration)
  3. Update application code to use new table
  4. Drop weekly_menu_plans table (final migration)
  
  ## Security
  - Enable RLS with same policies as weekly_menu_plans
  - Authenticated users can manage all menu recipes
*/

CREATE TABLE IF NOT EXISTS menu_recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_id text NOT NULL,
  meal_plan_id text NOT NULL,
  
  -- Lunes (Monday) recipe assignments
  lunes_desayuno_recipe_id text,
  lunes_colacion_am_recipe_id text,
  lunes_comida_recipe_id text,
  lunes_colacion_pm_recipe_id text,
  lunes_cena_recipe_id text,
  
  -- Martes (Tuesday) recipe assignments
  martes_desayuno_recipe_id text,
  martes_colacion_am_recipe_id text,
  martes_comida_recipe_id text,
  martes_colacion_pm_recipe_id text,
  martes_cena_recipe_id text,
  
  -- Miércoles (Wednesday) recipe assignments
  miercoles_desayuno_recipe_id text,
  miercoles_colacion_am_recipe_id text,
  miercoles_comida_recipe_id text,
  miercoles_colacion_pm_recipe_id text,
  miercoles_cena_recipe_id text,
  
  -- Jueves (Thursday) recipe assignments
  jueves_desayuno_recipe_id text,
  jueves_colacion_am_recipe_id text,
  jueves_comida_recipe_id text,
  jueves_colacion_pm_recipe_id text,
  jueves_cena_recipe_id text,
  
  -- Viernes (Friday) recipe assignments
  viernes_desayuno_recipe_id text,
  viernes_colacion_am_recipe_id text,
  viernes_comida_recipe_id text,
  viernes_colacion_pm_recipe_id text,
  viernes_cena_recipe_id text,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  
  -- Ensure each menu can have only one configuration per meal plan
  CONSTRAINT menu_recipes_menu_meal_plan_unique UNIQUE (menu_id, meal_plan_id)
);

-- Add foreign key constraints
ALTER TABLE menu_recipes 
ADD CONSTRAINT menu_recipes_menu_id_fkey 
FOREIGN KEY (menu_id) REFERENCES weekly_menus(menu_id) ON DELETE CASCADE;

ALTER TABLE menu_recipes 
ADD CONSTRAINT menu_recipes_meal_plan_id_fkey 
FOREIGN KEY (meal_plan_id) REFERENCES meal_plans(meal_plans_id) ON DELETE CASCADE;

-- Create indexes for query performance
CREATE INDEX IF NOT EXISTS menu_recipes_menu_id_idx ON menu_recipes(menu_id);
CREATE INDEX IF NOT EXISTS menu_recipes_meal_plan_id_idx ON menu_recipes(meal_plan_id);
CREATE INDEX IF NOT EXISTS menu_recipes_created_at_idx ON menu_recipes(created_at);

-- Enable Row Level Security
ALTER TABLE menu_recipes ENABLE ROW LEVEL SECURITY;

-- Create policy for authenticated users
CREATE POLICY "Users can manage menu recipes"
  ON menu_recipes
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create trigger for updated_at
CREATE TRIGGER update_menu_recipes_updated_at
  BEFORE UPDATE ON menu_recipes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add table comment
COMMENT ON TABLE menu_recipes IS 'Stores recipe assignments for weekly menus in a denormalized wide format. Each row represents one menu configuration for a specific meal plan, with columns for each day and meal type combination.';
