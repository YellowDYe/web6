/*
  # Add Customer Access to Order-Related Tables

  ## Overview
  Allow authenticated customers to view weeks, meal plans, recipes, weekly menus, 
  and menu recipes that are associated with their orders.

  ## Changes

  1. **Weeks Table**
     - Enable RLS
     - Add policy: Customers can view weeks associated with their orders

  2. **Meal Plans Table**
     - Enable RLS
     - Add policy: Customers can view meal plans associated with their orders

  3. **Recipes Table**
     - Enable RLS
     - Add policy: Customers can view recipes in their order menus

  4. **Weekly Menus Table**
     - Enable RLS
     - Add policy: Customers can view weekly menus for their orders

  5. **Menu Recipes Table**
     - Enable RLS
     - Add policy: Customers can view menu recipes for their orders

  ## Security Notes
  - Customers can ONLY view data related to their own orders
  - All policies verify through order ownership chain
  - Read-only access (SELECT only)
  - Admin policies remain unchanged
*/

-- Enable RLS on all related tables
ALTER TABLE weeks ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_recipes ENABLE ROW LEVEL SECURITY;

-- Drop existing customer policies if they exist
DROP POLICY IF EXISTS "Customers can view weeks in their orders" ON weeks;
DROP POLICY IF EXISTS "Customers can view meal plans in their orders" ON meal_plans;
DROP POLICY IF EXISTS "Customers can view recipes in their orders" ON recipes;
DROP POLICY IF EXISTS "Customers can view weekly menus for their orders" ON weekly_menus;
DROP POLICY IF EXISTS "Customers can view menu recipes for their orders" ON menu_recipes;

-- Policy: Customers can view weeks associated with their orders
CREATE POLICY "Customers can view weeks in their orders"
  ON weeks
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM order_weeks
      JOIN orders ON orders.order_id = order_weeks.order_id
      JOIN customers ON customers.customer_id = orders.customer_id
      WHERE order_weeks.week_id = weeks.week_id
      AND customers.auth_user_id = auth.uid()
    )
  );

-- Policy: Customers can view meal plans associated with their orders
CREATE POLICY "Customers can view meal plans in their orders"
  ON meal_plans
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM order_weeks
      JOIN orders ON orders.order_id = order_weeks.order_id
      JOIN customers ON customers.customer_id = orders.customer_id
      WHERE order_weeks.meal_plan_id = meal_plans.meal_plans_id
      AND customers.auth_user_id = auth.uid()
    )
  );

-- Policy: Customers can view weekly menus for their orders
-- Relationship: order_weeks.week_id -> weeks.week_id -> weeks.weekly_menu -> weekly_menus.menu_id
CREATE POLICY "Customers can view weekly menus for their orders"
  ON weekly_menus
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM order_weeks
      JOIN orders ON orders.order_id = order_weeks.order_id
      JOIN customers ON customers.customer_id = orders.customer_id
      JOIN weeks ON weeks.week_id = order_weeks.week_id
      WHERE weeks.weekly_menu = weekly_menus.menu_id
      AND customers.auth_user_id = auth.uid()
    )
  );

-- Policy: Customers can view menu recipes for their orders
-- Relationship: order_weeks -> weeks -> weekly_menus -> menu_recipes
CREATE POLICY "Customers can view menu recipes for their orders"
  ON menu_recipes
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM order_weeks
      JOIN orders ON orders.order_id = order_weeks.order_id
      JOIN customers ON customers.customer_id = orders.customer_id
      JOIN weeks ON weeks.week_id = order_weeks.week_id
      WHERE weeks.weekly_menu = menu_recipes.menu_id
      AND customers.auth_user_id = auth.uid()
    )
  );

-- Policy: Customers can view recipes in their order menus
-- This is complex because recipes are referenced in multiple columns in menu_recipes
CREATE POLICY "Customers can view recipes in their orders"
  ON recipes
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM menu_recipes
      JOIN weeks ON weeks.weekly_menu = menu_recipes.menu_id
      JOIN order_weeks ON order_weeks.week_id = weeks.week_id
      JOIN orders ON orders.order_id = order_weeks.order_id
      JOIN customers ON customers.customer_id = orders.customer_id
      WHERE (
        menu_recipes.lunes_desayuno_recipe_id = recipes.recipe_id OR
        menu_recipes.lunes_colacion_am_recipe_id = recipes.recipe_id OR
        menu_recipes.lunes_comida_recipe_id = recipes.recipe_id OR
        menu_recipes.lunes_colacion_pm_recipe_id = recipes.recipe_id OR
        menu_recipes.lunes_cena_recipe_id = recipes.recipe_id OR
        menu_recipes.martes_desayuno_recipe_id = recipes.recipe_id OR
        menu_recipes.martes_colacion_am_recipe_id = recipes.recipe_id OR
        menu_recipes.martes_comida_recipe_id = recipes.recipe_id OR
        menu_recipes.martes_colacion_pm_recipe_id = recipes.recipe_id OR
        menu_recipes.martes_cena_recipe_id = recipes.recipe_id OR
        menu_recipes.miercoles_desayuno_recipe_id = recipes.recipe_id OR
        menu_recipes.miercoles_colacion_am_recipe_id = recipes.recipe_id OR
        menu_recipes.miercoles_comida_recipe_id = recipes.recipe_id OR
        menu_recipes.miercoles_colacion_pm_recipe_id = recipes.recipe_id OR
        menu_recipes.miercoles_cena_recipe_id = recipes.recipe_id OR
        menu_recipes.jueves_desayuno_recipe_id = recipes.recipe_id OR
        menu_recipes.jueves_colacion_am_recipe_id = recipes.recipe_id OR
        menu_recipes.jueves_comida_recipe_id = recipes.recipe_id OR
        menu_recipes.jueves_colacion_pm_recipe_id = recipes.recipe_id OR
        menu_recipes.jueves_cena_recipe_id = recipes.recipe_id OR
        menu_recipes.viernes_desayuno_recipe_id = recipes.recipe_id OR
        menu_recipes.viernes_colacion_am_recipe_id = recipes.recipe_id OR
        menu_recipes.viernes_comida_recipe_id = recipes.recipe_id OR
        menu_recipes.viernes_colacion_pm_recipe_id = recipes.recipe_id OR
        menu_recipes.viernes_cena_recipe_id = recipes.recipe_id
      )
      AND customers.auth_user_id = auth.uid()
    )
  );

-- Grant SELECT permissions to authenticated users
GRANT SELECT ON weeks TO authenticated;
GRANT SELECT ON meal_plans TO authenticated;
GRANT SELECT ON recipes TO authenticated;
GRANT SELECT ON weekly_menus TO authenticated;
GRANT SELECT ON menu_recipes TO authenticated;
