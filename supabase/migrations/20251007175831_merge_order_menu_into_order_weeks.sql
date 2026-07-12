/*
  # Merge order_menu table into order_weeks - Part 1: Add Columns
  
  ## Overview
  This migration adds meal quantity columns to the order_weeks table, consolidating 
  the order_menu junction table into a single denormalized structure for improved 
  query performance and simplified data access.
  
  ## New Columns Added to order_weeks
  - meal_plan_id (text) - Reference to the meal plan for this order week
  - 25 quantity columns for each day/meal type combination:
    - Lunes_Desayuno_Qty, Lunes_Comida_Qty, Lunes_Cena_Qty, Lunes_ColacionAM_Qty, Lunes_ColacionPM_Qty
    - Martes_Desayuno_Qty, Martes_Comida_Qty, Martes_Cena_Qty, Martes_ColacionAM_Qty, Martes_ColacionPM_Qty
    - Miercoles_Desayuno_Qty, Miercoles_Comida_Qty, Miercoles_Cena_Qty, Miercoles_ColacionAM_Qty, Miercoles_ColacionPM_Qty
    - Jueves_Desayuno_Qty, Jueves_Comida_Qty, Jueves_Cena_Qty, Jueves_ColacionAM_Qty, Jueves_ColacionPM_Qty
    - Viernes_Desayuno_Qty, Viernes_Comida_Qty, Viernes_Cena_Qty, Viernes_ColacionAM_Qty, Viernes_ColacionPM_Qty
  
  ## Important Notes
  1. All quantity columns default to 0 (not null) for data integrity
  2. meal_plan_id is nullable initially to support phased migration
  3. No data is migrated in this step - that will be done in part 2
  4. Existing order_menu table remains intact for now as a backup
  5. Foreign key constraint for meal_plan_id will be added after data migration
  
  ## Security
  - Existing RLS policies on order_weeks remain unchanged
  - No new policies needed as columns are part of existing table
*/

-- Add meal_plan_id column to store the meal plan reference
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS meal_plan_id text;

-- Add quantity columns for Lunes (Monday)
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS lunes_desayuno_qty integer DEFAULT 0 NOT NULL;
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS lunes_colacion_am_qty integer DEFAULT 0 NOT NULL;
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS lunes_comida_qty integer DEFAULT 0 NOT NULL;
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS lunes_colacion_pm_qty integer DEFAULT 0 NOT NULL;
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS lunes_cena_qty integer DEFAULT 0 NOT NULL;

-- Add quantity columns for Martes (Tuesday)
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS martes_desayuno_qty integer DEFAULT 0 NOT NULL;
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS martes_colacion_am_qty integer DEFAULT 0 NOT NULL;
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS martes_comida_qty integer DEFAULT 0 NOT NULL;
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS martes_colacion_pm_qty integer DEFAULT 0 NOT NULL;
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS martes_cena_qty integer DEFAULT 0 NOT NULL;

-- Add quantity columns for Miércoles (Wednesday)
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS miercoles_desayuno_qty integer DEFAULT 0 NOT NULL;
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS miercoles_colacion_am_qty integer DEFAULT 0 NOT NULL;
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS miercoles_comida_qty integer DEFAULT 0 NOT NULL;
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS miercoles_colacion_pm_qty integer DEFAULT 0 NOT NULL;
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS miercoles_cena_qty integer DEFAULT 0 NOT NULL;

-- Add quantity columns for Jueves (Thursday)
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS jueves_desayuno_qty integer DEFAULT 0 NOT NULL;
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS jueves_colacion_am_qty integer DEFAULT 0 NOT NULL;
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS jueves_comida_qty integer DEFAULT 0 NOT NULL;
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS jueves_colacion_pm_qty integer DEFAULT 0 NOT NULL;
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS jueves_cena_qty integer DEFAULT 0 NOT NULL;

-- Add quantity columns for Viernes (Friday)
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS viernes_desayuno_qty integer DEFAULT 0 NOT NULL;
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS viernes_colacion_am_qty integer DEFAULT 0 NOT NULL;
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS viernes_comida_qty integer DEFAULT 0 NOT NULL;
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS viernes_colacion_pm_qty integer DEFAULT 0 NOT NULL;
ALTER TABLE order_weeks ADD COLUMN IF NOT EXISTS viernes_cena_qty integer DEFAULT 0 NOT NULL;

-- Add check constraints to ensure quantities are non-negative
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_lunes_desayuno_qty_check CHECK (lunes_desayuno_qty >= 0);
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_lunes_colacion_am_qty_check CHECK (lunes_colacion_am_qty >= 0);
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_lunes_comida_qty_check CHECK (lunes_comida_qty >= 0);
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_lunes_colacion_pm_qty_check CHECK (lunes_colacion_pm_qty >= 0);
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_lunes_cena_qty_check CHECK (lunes_cena_qty >= 0);

ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_martes_desayuno_qty_check CHECK (martes_desayuno_qty >= 0);
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_martes_colacion_am_qty_check CHECK (martes_colacion_am_qty >= 0);
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_martes_comida_qty_check CHECK (martes_comida_qty >= 0);
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_martes_colacion_pm_qty_check CHECK (martes_colacion_pm_qty >= 0);
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_martes_cena_qty_check CHECK (martes_cena_qty >= 0);

ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_miercoles_desayuno_qty_check CHECK (miercoles_desayuno_qty >= 0);
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_miercoles_colacion_am_qty_check CHECK (miercoles_colacion_am_qty >= 0);
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_miercoles_comida_qty_check CHECK (miercoles_comida_qty >= 0);
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_miercoles_colacion_pm_qty_check CHECK (miercoles_colacion_pm_qty >= 0);
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_miercoles_cena_qty_check CHECK (miercoles_cena_qty >= 0);

ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_jueves_desayuno_qty_check CHECK (jueves_desayuno_qty >= 0);
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_jueves_colacion_am_qty_check CHECK (jueves_colacion_am_qty >= 0);
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_jueves_comida_qty_check CHECK (jueves_comida_qty >= 0);
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_jueves_colacion_pm_qty_check CHECK (jueves_colacion_pm_qty >= 0);
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_jueves_cena_qty_check CHECK (jueves_cena_qty >= 0);

ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_viernes_desayuno_qty_check CHECK (viernes_desayuno_qty >= 0);
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_viernes_colacion_am_qty_check CHECK (viernes_colacion_am_qty >= 0);
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_viernes_comida_qty_check CHECK (viernes_comida_qty >= 0);
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_viernes_colacion_pm_qty_check CHECK (viernes_colacion_pm_qty >= 0);
ALTER TABLE order_weeks ADD CONSTRAINT order_weeks_viernes_cena_qty_check CHECK (viernes_cena_qty >= 0);

-- Create indexes for the new meal_plan_id column for query performance
CREATE INDEX IF NOT EXISTS order_weeks_meal_plan_id_idx ON order_weeks(meal_plan_id);

-- Add comment to document the new structure
COMMENT ON COLUMN order_weeks.meal_plan_id IS 'Reference to the meal plan selected for this order week';
