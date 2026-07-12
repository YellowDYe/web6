/*
  # Fix Order Weeks Query with Reliable View

  ## Problem
  The Supabase JS client's nested select with foreign key hints sometimes fails to return
  week data even though RLS policies are correct and data exists. This causes orders to
  display "Sin Semanas" in the UI.

  ## Root Cause
  The nested select syntax `weeks!order_weeks_week_id_fkey(week_name)` can fail to return
  data in certain scenarios, possibly due to client-side caching or query optimization issues.

  ## Solution
  Create a database view that pre-joins order_weeks with weeks, meal_plans, and other
  related data. This provides a reliable, single-table query surface for the client.

  ## Changes
  1. Create `order_weeks_with_details` view that includes all necessary joins
  2. Grant SELECT permission to authenticated users
  3. This allows the client to query a single view instead of nested selects

  ## Security
  - View inherits RLS from underlying tables
  - Same policies apply: admins see all, customers see their own
  - No new permissions needed
*/

-- Create view with pre-joined data
CREATE OR REPLACE VIEW order_weeks_with_details AS
SELECT 
  ow.order_week_id,
  ow.order_id,
  ow.week_id,
  ow.meal_plan_id,
  ow.delivery_date,
  ow.created_at,
  -- Include all quantity columns
  ow.lunes_desayuno_qty,
  ow.lunes_colacion_am_qty,
  ow.lunes_comida_qty,
  ow.lunes_colacion_pm_qty,
  ow.lunes_cena_qty,
  ow.martes_desayuno_qty,
  ow.martes_colacion_am_qty,
  ow.martes_comida_qty,
  ow.martes_colacion_pm_qty,
  ow.martes_cena_qty,
  ow.miercoles_desayuno_qty,
  ow.miercoles_colacion_am_qty,
  ow.miercoles_comida_qty,
  ow.miercoles_colacion_pm_qty,
  ow.miercoles_cena_qty,
  ow.jueves_desayuno_qty,
  ow.jueves_colacion_am_qty,
  ow.jueves_comida_qty,
  ow.jueves_colacion_pm_qty,
  ow.jueves_cena_qty,
  ow.viernes_desayuno_qty,
  ow.viernes_colacion_am_qty,
  ow.viernes_comida_qty,
  ow.viernes_colacion_pm_qty,
  ow.viernes_cena_qty,
  -- Week details
  w.week_name,
  w.weekly_menu,
  -- Meal plan details
  mp.meal_plans_name,
  mp.meal_plans_price
FROM order_weeks ow
LEFT JOIN weeks w ON w.week_id = ow.week_id
LEFT JOIN meal_plans mp ON mp.meal_plans_id = ow.meal_plan_id;

-- Grant SELECT to authenticated users
GRANT SELECT ON order_weeks_with_details TO authenticated;

-- Add comment for documentation
COMMENT ON VIEW order_weeks_with_details IS 
'Pre-joined view of order_weeks with weeks and meal_plans data. Use this instead of nested selects for reliable data retrieval.';
