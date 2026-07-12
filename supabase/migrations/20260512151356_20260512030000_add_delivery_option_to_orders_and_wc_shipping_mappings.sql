/*
  # Add delivery_option_id to orders + WooCommerce shipping method mappings

  ## Summary
  Two changes to support resolving a delivery option from an incoming WooCommerce order:

  1. `orders` gets a new nullable `delivery_option_id` column so any order (manual or
     imported) can carry its delivery option reference.

  2. A new `woocommerce_shipping_mappings` table maps a WooCommerce shipping method ID
     (e.g. "flat_rate", "free_shipping", "local_pickup") to a local delivery_options row.
     The webhook reads the first shipping line from the incoming WC order, looks it up here,
     and writes the matched delivery_option_id onto the new orders column.

  3. Removes `delivery_option_id` from `woocommerce_product_mappings` — that field has
     been moved to the order level.

  ## New columns
  - `orders.delivery_option_id` (text, nullable, FK → delivery_options.delivery_options_id)

  ## New table: woocommerce_shipping_mappings
  - `id` uuid PK
  - `wc_method_id` text UNIQUE NOT NULL  — WC shipping method ID (e.g. "flat_rate:1")
  - `method_title` text NOT NULL DEFAULT '' — human label for the admin UI
  - `delivery_option_id` text NOT NULL FK → delivery_options.delivery_options_id
  - `is_active` boolean NOT NULL DEFAULT true
  - `created_at` / `updated_at` timestamptz

  ## Security
  - RLS enabled on woocommerce_shipping_mappings
  - Admin/Manager CRUD; service role SELECT for webhook processing
  - orders delivery_option_id inherits existing orders RLS policies
*/

-- ── 1. Add delivery_option_id to orders ──────────────────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'delivery_option_id'
  ) THEN
    ALTER TABLE orders
      ADD COLUMN delivery_option_id text
        REFERENCES delivery_options(delivery_options_id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_orders_delivery_option_id
  ON orders(delivery_option_id);

-- ── 2. Remove delivery_option_id from woocommerce_product_mappings ────────────
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'woocommerce_product_mappings' AND column_name = 'delivery_option_id'
  ) THEN
    ALTER TABLE woocommerce_product_mappings DROP COLUMN delivery_option_id;
  END IF;
END $$;

-- ── 3. Create woocommerce_shipping_mappings ───────────────────────────────────
CREATE TABLE IF NOT EXISTS woocommerce_shipping_mappings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wc_method_id text NOT NULL,
  method_title text NOT NULL DEFAULT '',
  delivery_option_id text NOT NULL
    REFERENCES delivery_options(delivery_options_id) ON DELETE CASCADE,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT woocommerce_shipping_mappings_wc_method_id_unique UNIQUE (wc_method_id)
);

CREATE INDEX IF NOT EXISTS idx_woocommerce_shipping_mappings_wc_method_id
  ON woocommerce_shipping_mappings(wc_method_id);

CREATE INDEX IF NOT EXISTS idx_woocommerce_shipping_mappings_delivery_option_id
  ON woocommerce_shipping_mappings(delivery_option_id);

ALTER TABLE woocommerce_shipping_mappings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin users can select woocommerce_shipping_mappings"
  ON woocommerce_shipping_mappings FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can insert woocommerce_shipping_mappings"
  ON woocommerce_shipping_mappings FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin users can update woocommerce_shipping_mappings"
  ON woocommerce_shipping_mappings FOR UPDATE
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

CREATE POLICY "Admin users can delete woocommerce_shipping_mappings"
  ON woocommerce_shipping_mappings FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Service role can select woocommerce_shipping_mappings"
  ON woocommerce_shipping_mappings FOR SELECT
  TO service_role
  USING (true);
