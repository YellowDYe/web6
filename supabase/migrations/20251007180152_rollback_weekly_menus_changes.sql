/*
  # Rollback weekly_menus column additions
  
  ## Overview
  This migration removes the columns we added to weekly_menus in the previous
  migration, as we need to reconsider the design approach.
  
  ## Changes
  - Remove meal_plan_id column
  - Remove all recipe_id columns added earlier
  
  ## Rationale
  The original design has weeks.weekly_menu as a foreign key to weekly_menus.menu_id
  with a unique constraint. We need to maintain this relationship, which means
  weekly_menus rows should stay one-per-menu, not one-per-menu-per-plan.
  
  Instead, we'll need a different approach that maintains the menu metadata
  while storing recipes differently.
*/

-- Remove meal_plan_id column
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS meal_plan_id CASCADE;

-- Remove all recipe_id columns for Lunes
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS lunes_desayuno_recipe_id CASCADE;
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS lunes_colacion_am_recipe_id CASCADE;
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS lunes_comida_recipe_id CASCADE;
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS lunes_colacion_pm_recipe_id CASCADE;
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS lunes_cena_recipe_id CASCADE;

-- Remove all recipe_id columns for Martes
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS martes_desayuno_recipe_id CASCADE;
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS martes_colacion_am_recipe_id CASCADE;
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS martes_comida_recipe_id CASCADE;
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS martes_colacion_pm_recipe_id CASCADE;
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS martes_cena_recipe_id CASCADE;

-- Remove all recipe_id columns for Miércoles
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS miercoles_desayuno_recipe_id CASCADE;
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS miercoles_colacion_am_recipe_id CASCADE;
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS miercoles_comida_recipe_id CASCADE;
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS miercoles_colacion_pm_recipe_id CASCADE;
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS miercoles_cena_recipe_id CASCADE;

-- Remove all recipe_id columns for Jueves
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS jueves_desayuno_recipe_id CASCADE;
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS jueves_colacion_am_recipe_id CASCADE;
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS jueves_comida_recipe_id CASCADE;
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS jueves_colacion_pm_recipe_id CASCADE;
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS jueves_cena_recipe_id CASCADE;

-- Remove all recipe_id columns for Viernes
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS viernes_desayuno_recipe_id CASCADE;
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS viernes_colacion_am_recipe_id CASCADE;
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS viernes_comida_recipe_id CASCADE;
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS viernes_colacion_pm_recipe_id CASCADE;
ALTER TABLE weekly_menus DROP COLUMN IF EXISTS viernes_cena_recipe_id CASCADE;
