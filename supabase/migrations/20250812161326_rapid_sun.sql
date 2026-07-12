/*
  # Restructure weekly_menu_plans table

  1. Schema Changes
    - Create new normalized weekly_menu_plans table structure
    - Each meal type and recipe becomes a separate row
    - Remove old denormalized columns
    - Add proper constraints and indexes

  2. Data Migration
    - Migrate existing data from old structure to new structure
    - Preserve all existing meal assignments
    - Handle null recipe assignments appropriately

  3. Security
    - Enable RLS on new table structure
    - Add policy for authenticated users to manage weekly menu plans
    - Add updated_at trigger

  4. Constraints
    - Add check constraint for valid day_of_week values
    - Add check constraint for valid meal_type values
    - Add unique constraint to prevent duplicate entries
    - Add foreign key constraints for referential integrity
*/

-- First, create a backup of the existing data
CREATE TABLE IF NOT EXISTS weekly_menu_plans_backup AS 
SELECT * FROM weekly_menu_plans;

-- Create the new weekly_menu_plans table structure
CREATE TABLE IF NOT EXISTS weekly_menu_plans_new (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_id text NOT NULL,
  meal_plan_id text NOT NULL,
  day_of_week text NOT NULL,
  meal_type text NOT NULL,
  recipe_id text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  
  -- Constraints
  CONSTRAINT weekly_menu_plans_new_day_of_week_check 
    CHECK (day_of_week = ANY (ARRAY['Lunes'::text, 'Martes'::text, 'Miércoles'::text, 'Jueves'::text, 'Viernes'::text])),
  
  CONSTRAINT weekly_menu_plans_new_meal_type_check 
    CHECK (meal_type = ANY (ARRAY['Desayuno'::text, 'Colación AM'::text, 'Comida'::text, 'Colación PM'::text, 'Cena'::text])),
  
  -- Unique constraint to prevent duplicate entries
  CONSTRAINT weekly_menu_plans_new_unique_entry 
    UNIQUE (menu_id, meal_plan_id, day_of_week, meal_type),
  
  -- Foreign key constraints
  CONSTRAINT weekly_menu_plans_new_menu_id_fkey 
    FOREIGN KEY (menu_id) REFERENCES weekly_menus(menu_id) ON DELETE CASCADE,
  
  CONSTRAINT weekly_menu_plans_new_meal_plan_id_fkey 
    FOREIGN KEY (meal_plan_id) REFERENCES meal_plans(meal_plans_id),
  
  CONSTRAINT weekly_menu_plans_new_recipe_id_fkey 
    FOREIGN KEY (recipe_id) REFERENCES recipes(recipe_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS weekly_menu_plans_new_menu_id_idx ON weekly_menu_plans_new(menu_id);
CREATE INDEX IF NOT EXISTS weekly_menu_plans_new_meal_plan_id_idx ON weekly_menu_plans_new(meal_plan_id);
CREATE INDEX IF NOT EXISTS weekly_menu_plans_new_day_of_week_idx ON weekly_menu_plans_new(day_of_week);
CREATE INDEX IF NOT EXISTS weekly_menu_plans_new_meal_type_idx ON weekly_menu_plans_new(meal_type);
CREATE INDEX IF NOT EXISTS weekly_menu_plans_new_recipe_id_idx ON weekly_menu_plans_new(recipe_id);
CREATE INDEX IF NOT EXISTS weekly_menu_plans_new_created_at_idx ON weekly_menu_plans_new(created_at);

-- Migrate existing data from old structure to new structure
DO $$
DECLARE
  old_plan RECORD;
  meal_types TEXT[] := ARRAY['desayuno', 'colacion_am', 'comida', 'colacion_pm', 'cena'];
  meal_type_labels TEXT[] := ARRAY['Desayuno', 'Colación AM', 'Comida', 'Colación PM', 'Cena'];
  meal_type TEXT;
  meal_type_label TEXT;
  recipe_id TEXT;
  i INTEGER;
BEGIN
  -- Loop through all existing weekly menu plans
  FOR old_plan IN 
    SELECT * FROM weekly_menu_plans 
  LOOP
    -- Loop through each meal type
    FOR i IN 1..array_length(meal_types, 1) LOOP
      meal_type := meal_types[i];
      meal_type_label := meal_type_labels[i];
      
      -- Get the recipe_id for this meal type
      EXECUTE format('SELECT $1.%I', meal_type || '_recipe_id') 
      INTO recipe_id 
      USING old_plan;
      
      -- Only insert if recipe_id is not null
      IF recipe_id IS NOT NULL THEN
        INSERT INTO weekly_menu_plans_new (
          menu_id,
          meal_plan_id,
          day_of_week,
          meal_type,
          recipe_id,
          created_at,
          updated_at
        ) VALUES (
          old_plan.menu_id,
          old_plan.meal_plan_id,
          old_plan.day_of_week,
          meal_type_label,
          recipe_id,
          old_plan.created_at,
          old_plan.updated_at
        );
      END IF;
    END LOOP;
  END LOOP;
END $$;

-- Drop the old table and rename the new one
DROP TABLE IF EXISTS weekly_menu_plans CASCADE;
ALTER TABLE weekly_menu_plans_new RENAME TO weekly_menu_plans;

-- Rename constraints to match the new table name
ALTER TABLE weekly_menu_plans RENAME CONSTRAINT weekly_menu_plans_new_day_of_week_check TO weekly_menu_plans_day_of_week_check;
ALTER TABLE weekly_menu_plans RENAME CONSTRAINT weekly_menu_plans_new_meal_type_check TO weekly_menu_plans_meal_type_check;
ALTER TABLE weekly_menu_plans RENAME CONSTRAINT weekly_menu_plans_new_unique_entry TO weekly_menu_plans_unique_entry;
ALTER TABLE weekly_menu_plans RENAME CONSTRAINT weekly_menu_plans_new_menu_id_fkey TO weekly_menu_plans_menu_id_fkey;
ALTER TABLE weekly_menu_plans RENAME CONSTRAINT weekly_menu_plans_new_meal_plan_id_fkey TO weekly_menu_plans_meal_plan_id_fkey;
ALTER TABLE weekly_menu_plans RENAME CONSTRAINT weekly_menu_plans_new_recipe_id_fkey TO weekly_menu_plans_recipe_id_fkey;

-- Rename indexes to match the new table name
ALTER INDEX IF EXISTS weekly_menu_plans_new_menu_id_idx RENAME TO weekly_menu_plans_menu_id_idx;
ALTER INDEX IF EXISTS weekly_menu_plans_new_meal_plan_id_idx RENAME TO weekly_menu_plans_meal_plan_id_idx;
ALTER INDEX IF EXISTS weekly_menu_plans_new_day_of_week_idx RENAME TO weekly_menu_plans_day_of_week_idx;
ALTER INDEX IF EXISTS weekly_menu_plans_new_meal_type_idx RENAME TO weekly_menu_plans_meal_type_idx;
ALTER INDEX IF EXISTS weekly_menu_plans_new_recipe_id_idx RENAME TO weekly_menu_plans_recipe_id_idx;
ALTER INDEX IF EXISTS weekly_menu_plans_new_created_at_idx RENAME TO weekly_menu_plans_created_at_idx;

-- Enable Row Level Security
ALTER TABLE weekly_menu_plans ENABLE ROW LEVEL SECURITY;

-- Create policy for authenticated users
CREATE POLICY "Users can manage weekly menu plans"
  ON weekly_menu_plans
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_weekly_menu_plans_updated_at
  BEFORE UPDATE ON weekly_menu_plans
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();