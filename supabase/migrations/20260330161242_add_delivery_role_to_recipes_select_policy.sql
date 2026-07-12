/*
  # Add DELIVERY role to recipes SELECT policy

  ## Problem
  The "Users can view recipes" policy on the `recipes` table allowed roles:
  ADMIN, MANAGER, STAFF, AGENTE — but NOT DELIVERY.

  The `menu_recipes` SELECT policy already includes DELIVERY, so when
  deliveryService.ts queries `recipes` to fetch recipe names for labels,
  DELIVERY-role users were blocked by RLS, causing all dishes to show
  as "Sin Receta" on delivery labels.

  ## Changes
  - Drop the existing "Users can view recipes" SELECT policy
  - Recreate it with 'DELIVERY' added to the allowed roles array
*/

DROP POLICY IF EXISTS "Users can view recipes" ON recipes;

CREATE POLICY "Users can view recipes"
  ON recipes
  FOR SELECT
  TO authenticated
  USING (
    (EXISTS (
      SELECT 1
      FROM ((((menu_recipes
        JOIN weeks ON (weeks.weekly_menu = menu_recipes.menu_id))
        JOIN order_weeks ON (order_weeks.week_id = weeks.week_id))
        JOIN orders ON (orders.order_id = order_weeks.order_id))
        JOIN customers ON (customers.customer_id = orders.customer_id))
      WHERE (
        (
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
        AND customers.auth_user_id = (SELECT auth.uid())
      )
    ))
    OR
    (EXISTS (
      SELECT 1
      FROM app_users
      WHERE (
        app_users.auth_user_id = (SELECT auth.uid()) AND
        app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'STAFF'::text, 'AGENTE'::text, 'DELIVERY'::text]) AND
        app_users.is_active = true
      )
    ))
  );
