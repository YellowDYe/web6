/*
  # Merge weekly_menu_plans table into weekly_menus - Part 1: Add Columns
  
  ## Overview
  This migration adds recipe_id columns to the weekly_menus table for each meal plan,
  consolidating the weekly_menu_plans junction table into a single denormalized 
  structure for improved query performance and simplified menu management.
  
  ## New Columns Added to weekly_menus
  - meal_plan_id (text) - Reference to the meal plan for this menu
  - 25 recipe_id columns for each day/meal type combination:
    - Lunes_Desayuno_recipe_id, Lunes_Comida_recipe_id, Lunes_Cena_recipe_id, Lunes_ColacionAM_recipe_id, Lunes_ColacionPM_recipe_id
    - Martes_Desayuno_recipe_id, Martes_Comida_recipe_id, Martes_Cena_recipe_id, Martes_ColacionAM_recipe_id, Martes_ColacionPM_recipe_id
    - Miercoles_Desayuno_recipe_id, Miercoles_Comida_recipe_id, Miercoles_Cena_recipe_id, Miercoles_ColacionAM_recipe_id, Miercoles_ColacionPM_recipe_id
    - Jueves_Desayuno_recipe_id, Jueves_Comida_recipe_id, Jueves_Cena_recipe_id, Jueves_ColacionAM_recipe_id, Jueves_ColacionPM_recipe_id
    - Viernes_Desayuno_recipe_id, Viernes_Comida_recipe_id, Viernes_Cena_recipe_id, Viernes_ColacionAM_recipe_id, Viernes_ColacionPM_recipe_id
  
  ## Important Notes
  1. All recipe_id columns are nullable to allow optional meal assignments
  2. meal_plan_id is nullable initially to support phased migration
  3. No data is migrated in this step - that will be done in part 2
  4. Existing weekly_menu_plans table remains intact for now as a backup
  5. Foreign key constraints will be added after data migration
  
  ## Security
  - Existing RLS policies on weekly_menus remain unchanged
  - No new policies needed as columns are part of existing table
*/

-- Add meal_plan_id column to store the meal plan reference
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS meal_plan_id text;

-- Add recipe_id columns for Lunes (Monday)
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS lunes_desayuno_recipe_id text;
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS lunes_colacion_am_recipe_id text;
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS lunes_comida_recipe_id text;
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS lunes_colacion_pm_recipe_id text;
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS lunes_cena_recipe_id text;

-- Add recipe_id columns for Martes (Tuesday)
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS martes_desayuno_recipe_id text;
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS martes_colacion_am_recipe_id text;
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS martes_comida_recipe_id text;
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS martes_colacion_pm_recipe_id text;
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS martes_cena_recipe_id text;

-- Add recipe_id columns for Miércoles (Wednesday)
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS miercoles_desayuno_recipe_id text;
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS miercoles_colacion_am_recipe_id text;
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS miercoles_comida_recipe_id text;
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS miercoles_colacion_pm_recipe_id text;
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS miercoles_cena_recipe_id text;

-- Add recipe_id columns for Jueves (Thursday)
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS jueves_desayuno_recipe_id text;
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS jueves_colacion_am_recipe_id text;
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS jueves_comida_recipe_id text;
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS jueves_colacion_pm_recipe_id text;
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS jueves_cena_recipe_id text;

-- Add recipe_id columns for Viernes (Friday)
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS viernes_desayuno_recipe_id text;
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS viernes_colacion_am_recipe_id text;
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS viernes_comida_recipe_id text;
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS viernes_colacion_pm_recipe_id text;
ALTER TABLE weekly_menus ADD COLUMN IF NOT EXISTS viernes_cena_recipe_id text;

-- Create indexes for the new meal_plan_id column for query performance
CREATE INDEX IF NOT EXISTS weekly_menus_meal_plan_id_idx ON weekly_menus(meal_plan_id);

-- Add comments to document the new structure
COMMENT ON COLUMN weekly_menus.meal_plan_id IS 'Reference to the meal plan for this menu configuration';
COMMENT ON TABLE weekly_menus IS 'Weekly menu configurations with embedded recipe assignments per day and meal type. Each row now represents a complete menu for a specific meal plan.';
