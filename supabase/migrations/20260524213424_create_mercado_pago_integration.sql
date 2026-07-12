/*
  # Create Mercado Pago Integration Tables

  1. New Tables
    - `mercado_pago_config` - API credentials and connection settings
      - `id` (uuid, primary key)
      - `access_token` (text) - Mercado Pago API access token
      - `user_id` (text, nullable) - MP collector/user ID
      - `is_active` (boolean, default false)
      - `last_sync_at` (timestamptz, nullable)
      - `created_at`, `updated_at` (timestamptz)

    - `mercado_pago_movements` - Imported movements for review
      - `id` (uuid, primary key)
      - `movement_id` (text, unique) - Sequential ID (MPM1, MPM2, ...)
      - `mp_payment_id` (text, unique) - MP payment ID for deduplication
      - `date_created` (timestamptz) - Movement date
      - `description` (text) - Description from MP
      - `payment_type` (text) - withdrawal, transfer, fee, etc.
      - `payment_method` (text) - account_money, bank_transfer, etc.
      - `currency` (text, default MXN)
      - `transaction_amount` (numeric 12,2) - Gross amount
      - `fee_amount` (numeric 12,2) - Fees/commissions
      - `net_amount` (numeric 12,2) - Net after fees
      - `payer_email` (text, nullable)
      - `external_reference` (text, nullable)
      - `import_status` (text) - pending / approved / rejected
      - `expense_id` (text, nullable) - Link to created expense
      - `rejection_reason` (text, nullable)
      - `matched_rule_id` (uuid, nullable) - Rule that was applied
      - `raw_data` (jsonb, nullable) - Full API response
      - `created_at`, `updated_at` (timestamptz)

    - `mercado_pago_rules` - Auto-classification rules
      - `id` (uuid, primary key)
      - `rule_name` (text) - Human-readable name
      - `description_pattern` (text) - Pattern to match on description
      - `payment_type_pattern` (text, nullable) - Match on payment type
      - `rule_action` (text) - classify / discard
      - `expense_concept_id`, `supplier_id`, `bank_account_id` (text, nullable)
      - `is_active` (boolean, default true)
      - `created_at`, `updated_at` (timestamptz)

  2. Security
    - RLS enabled on all three tables
    - Admin/Manager-only access policies for SELECT, INSERT, UPDATE, DELETE

  3. Important Notes
    - Uses app_users table with auth_user_id and role_id fields for RLS
    - Indexes on import_status, date_created, and payment_type for performance
*/

-- Mercado Pago Configuration Table
CREATE TABLE IF NOT EXISTS mercado_pago_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  access_token text NOT NULL DEFAULT '',
  user_id text,
  is_active boolean NOT NULL DEFAULT false,
  last_sync_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE mercado_pago_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin/Manager can select mercado_pago_config"
  ON mercado_pago_config FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin/Manager can insert mercado_pago_config"
  ON mercado_pago_config FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin/Manager can update mercado_pago_config"
  ON mercado_pago_config FOR UPDATE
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

CREATE POLICY "Admin/Manager can delete mercado_pago_config"
  ON mercado_pago_config FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

-- Mercado Pago Movements Table
CREATE TABLE IF NOT EXISTS mercado_pago_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  movement_id text UNIQUE NOT NULL,
  mp_payment_id text UNIQUE NOT NULL,
  date_created timestamptz NOT NULL,
  description text NOT NULL DEFAULT '',
  payment_type text NOT NULL DEFAULT '',
  payment_method text NOT NULL DEFAULT '',
  currency text NOT NULL DEFAULT 'MXN',
  transaction_amount numeric(12,2) NOT NULL DEFAULT 0,
  fee_amount numeric(12,2) NOT NULL DEFAULT 0,
  net_amount numeric(12,2) NOT NULL DEFAULT 0,
  payer_email text,
  external_reference text,
  import_status text NOT NULL DEFAULT 'pending',
  expense_id text,
  rejection_reason text,
  matched_rule_id uuid,
  raw_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE mercado_pago_movements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin/Manager can select mercado_pago_movements"
  ON mercado_pago_movements FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin/Manager can insert mercado_pago_movements"
  ON mercado_pago_movements FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin/Manager can update mercado_pago_movements"
  ON mercado_pago_movements FOR UPDATE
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

CREATE POLICY "Admin/Manager can delete mercado_pago_movements"
  ON mercado_pago_movements FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

CREATE INDEX IF NOT EXISTS idx_mp_movements_import_status
  ON mercado_pago_movements(import_status);

CREATE INDEX IF NOT EXISTS idx_mp_movements_date_created
  ON mercado_pago_movements(date_created);

CREATE INDEX IF NOT EXISTS idx_mp_movements_payment_type
  ON mercado_pago_movements(payment_type);

-- Mercado Pago Rules Table
CREATE TABLE IF NOT EXISTS mercado_pago_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_name text NOT NULL,
  description_pattern text NOT NULL DEFAULT '',
  payment_type_pattern text,
  rule_action text NOT NULL DEFAULT 'classify',
  expense_concept_id text,
  supplier_id text,
  bank_account_id text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE mercado_pago_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin/Manager can select mercado_pago_rules"
  ON mercado_pago_rules FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin/Manager can insert mercado_pago_rules"
  ON mercado_pago_rules FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );

CREATE POLICY "Admin/Manager can update mercado_pago_rules"
  ON mercado_pago_rules FOR UPDATE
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

CREATE POLICY "Admin/Manager can delete mercado_pago_rules"
  ON mercado_pago_rules FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.app_users
      WHERE app_users.auth_user_id = (SELECT auth.uid())
        AND app_users.role_id = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text])
        AND app_users.is_active = true
    )
  );
