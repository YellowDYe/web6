/*
  # WooCommerce Integration

  ## Overview
  Adds three tables to support importing orders from a WooCommerce store.

  ## New Tables

  ### 1. woocommerce_config
  Stores connection credentials for the WooCommerce REST API and webhook verification.
  - `store_url`: Full URL of the WooCommerce store (e.g. https://mitienda.com)
  - `consumer_key`: WooCommerce REST API Consumer Key (ck_...)
  - `consumer_secret`: WooCommerce REST API Consumer Secret (cs_...)
  - `webhook_secret`: Shared secret used to verify incoming webhook signatures (HMAC-SHA256)
  - `cutoff_day`: Day of week (0=Sunday...6=Saturday) after which new orders go to week+2. Default 5 (Friday).
  - `cutoff_hour`: Hour (0-23, Mexico City time) of the cutoff on cutoff_day. Default 12.
  - `is_active`: Whether this configuration is active
  - `last_sync_at`: Timestamp of the last successful manual sync

  ### 2. woocommerce_product_mappings
  Maps a WooCommerce product ID to a specific meal plan + days + meal types combination.
  - `wc_product_id`: The product ID from WooCommerce (text to support variable products)
  - `product_name`: Human-readable display label for admin UI
  - `meal_plan_id`: FK to meal_plans.meal_plans_id — which plan this product maps to
  - `days_of_week`: Array of days e.g. ["Lunes","Martes","Miércoles","Jueves","Viernes"]
  - `meal_types`: Array of meal type labels e.g. ["Comida"] or ["Desayuno","Comida","Cena"]
  - `default_delivery_offset_days`: Days after week_date to set as delivery_date (default 3)
  - `is_active`: Whether this mapping is used when processing incoming orders

  ### 3. woocommerce_order_imports
  Audit log of every WooCommerce order the webhook has attempted to process.
  - `wc_order_id`: WooCommerce order ID
  - `wc_order_number`: WooCommerce human-readable order number
  - `app_order_id`: The order_id created in this app (nullable until created)
  - `status`: pending_review | approved | failed | duplicate
  - `customer_email`: Customer email from WC order
  - `raw_payload`: Full JSON body of the WooCommerce webhook payload (for debugging)
  - `error_message`: Error details if processing failed
  - `imported_at`: When the webhook was received

  ## Security
  - RLS enabled on all three tables
  - Admin/Manager access only for config and mappings
  - Service role can write to order_imports (used by the edge function)
*/

-- ============================================================
-- 1. woocommerce_config
-- ============================================================
CREATE TABLE IF NOT EXISTS woocommerce_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_url text NOT NULL DEFAULT '',
  consumer_key text NOT NULL DEFAULT '',
  consumer_secret text NOT NULL DEFAULT '',
  webhook_secret text NOT NULL DEFAULT '',
  cutoff_day integer NOT NULL DEFAULT 5 CHECK (cutoff_day >= 0 AND cutoff_day <= 6),
  cutoff_hour integer NOT NULL DEFAULT 12 CHECK (cutoff_hour >= 0 AND cutoff_hour <= 23),
  is_active boolean NOT NULL DEFAULT true,
  last_sync_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE woocommerce_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin users can select woocommerce_config"
  ON woocommerce_config FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can insert woocommerce_config"
  ON woocommerce_config FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can update woocommerce_config"
  ON woocommerce_config FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can delete woocommerce_config"
  ON woocommerce_config FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

-- ============================================================
-- 2. woocommerce_product_mappings
-- ============================================================
CREATE TABLE IF NOT EXISTS woocommerce_product_mappings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wc_product_id text NOT NULL,
  product_name text NOT NULL DEFAULT '',
  meal_plan_id text NOT NULL REFERENCES meal_plans(meal_plans_id) ON DELETE RESTRICT,
  days_of_week text[] NOT NULL DEFAULT '{}',
  meal_types text[] NOT NULL DEFAULT '{}',
  default_delivery_offset_days integer NOT NULL DEFAULT 3 CHECK (default_delivery_offset_days >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT woocommerce_product_mappings_wc_product_id_unique UNIQUE (wc_product_id)
);

CREATE INDEX IF NOT EXISTS idx_woocommerce_product_mappings_wc_product_id
  ON woocommerce_product_mappings(wc_product_id);

CREATE INDEX IF NOT EXISTS idx_woocommerce_product_mappings_meal_plan_id
  ON woocommerce_product_mappings(meal_plan_id);

ALTER TABLE woocommerce_product_mappings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin users can select woocommerce_product_mappings"
  ON woocommerce_product_mappings FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can insert woocommerce_product_mappings"
  ON woocommerce_product_mappings FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can update woocommerce_product_mappings"
  ON woocommerce_product_mappings FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can delete woocommerce_product_mappings"
  ON woocommerce_product_mappings FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

-- Service role needs read access to mappings during webhook processing
CREATE POLICY "Service role can select woocommerce_product_mappings"
  ON woocommerce_product_mappings FOR SELECT
  TO service_role
  USING (true);

-- ============================================================
-- 3. woocommerce_order_imports
-- ============================================================
CREATE TABLE IF NOT EXISTS woocommerce_order_imports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wc_order_id text NOT NULL,
  wc_order_number text NOT NULL DEFAULT '',
  app_order_id text,
  status text NOT NULL DEFAULT 'pending_review'
    CHECK (status IN ('pending_review', 'approved', 'failed', 'duplicate')),
  customer_email text NOT NULL DEFAULT '',
  raw_payload jsonb,
  error_message text,
  imported_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_woocommerce_order_imports_wc_order_id
  ON woocommerce_order_imports(wc_order_id);

CREATE INDEX IF NOT EXISTS idx_woocommerce_order_imports_status
  ON woocommerce_order_imports(status);

CREATE INDEX IF NOT EXISTS idx_woocommerce_order_imports_imported_at
  ON woocommerce_order_imports(imported_at DESC);

ALTER TABLE woocommerce_order_imports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin users can select woocommerce_order_imports"
  ON woocommerce_order_imports FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can update woocommerce_order_imports"
  ON woocommerce_order_imports FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

-- Edge function (service role) writes audit records
CREATE POLICY "Service role can insert woocommerce_order_imports"
  ON woocommerce_order_imports FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Service role can update woocommerce_order_imports"
  ON woocommerce_order_imports FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Service role reads config during webhook processing
CREATE POLICY "Service role can select woocommerce_config"
  ON woocommerce_config FOR SELECT
  TO service_role
  USING (true);
