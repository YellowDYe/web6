/*
  # Create Coupons System

  1. New Tables
    - `coupons`
      - `id` (bigserial, primary key)
      - `code` (text, unique, not null) - The coupon code customers will enter
      - `description` (text) - What the coupon is for
      - `discount_type` (text, not null) - Either 'percentage' or 'fixed'
      - `discount_value` (numeric, not null) - The discount amount (% or fixed)
      - `min_purchase_amount` (numeric) - Minimum order amount to use coupon
      - `max_discount_amount` (numeric) - Maximum discount cap for percentage coupons
      - `usage_limit` (integer) - Total number of times coupon can be used (null = unlimited)
      - `usage_limit_per_customer` (integer) - How many times each customer can use it
      - `valid_from` (timestamptz, not null) - When coupon becomes active
      - `valid_until` (timestamptz) - When coupon expires (null = no expiration)
      - `is_active` (boolean, default true) - Whether coupon is currently active
      - `created_at` (timestamptz, default now())
      - `updated_at` (timestamptz, default now())
    
    - `coupon_usage`
      - `id` (bigserial, primary key)
      - `coupon_id` (bigint, references coupons)
      - `customer_id` (uuid, references customers)
      - `order_id` (uuid, references orders)
      - `discount_applied` (numeric, not null) - Actual discount amount applied
      - `used_at` (timestamptz, default now())

  2. Security
    - Enable RLS on both tables
    - Admins can manage all coupons
    - Users with coupon permissions can access coupons
    - Coupon usage is tracked automatically

  3. Indexes
    - Index on coupon code for fast lookups
    - Index on customer_id in coupon_usage for usage tracking

  4. Permissions
    - Add coupons_view, coupons_manage permissions
    - Assign to ADMIN role
*/

-- Create coupons table
CREATE TABLE IF NOT EXISTS coupons (
  id bigserial PRIMARY KEY,
  code text UNIQUE NOT NULL,
  description text,
  discount_type text NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value numeric NOT NULL CHECK (discount_value > 0),
  min_purchase_amount numeric CHECK (min_purchase_amount >= 0),
  max_discount_amount numeric CHECK (max_discount_amount >= 0),
  usage_limit integer CHECK (usage_limit > 0),
  usage_limit_per_customer integer CHECK (usage_limit_per_customer > 0),
  valid_from timestamptz NOT NULL DEFAULT now(),
  valid_until timestamptz,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT valid_date_range CHECK (valid_until IS NULL OR valid_until > valid_from)
);

-- Create coupon_usage table
CREATE TABLE IF NOT EXISTS coupon_usage (
  id bigserial PRIMARY KEY,
  coupon_id bigint NOT NULL REFERENCES coupons(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  order_id uuid REFERENCES orders(id) ON DELETE SET NULL,
  discount_applied numeric NOT NULL CHECK (discount_applied >= 0),
  used_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_coupons_code ON coupons(code);
CREATE INDEX IF NOT EXISTS idx_coupons_active ON coupons(is_active, valid_from, valid_until);
CREATE INDEX IF NOT EXISTS idx_coupon_usage_coupon_id ON coupon_usage(coupon_id);
CREATE INDEX IF NOT EXISTS idx_coupon_usage_customer_id ON coupon_usage(customer_id);
CREATE INDEX IF NOT EXISTS idx_coupon_usage_order_id ON coupon_usage(order_id);

-- Enable RLS
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupon_usage ENABLE ROW LEVEL SECURITY;

-- RLS Policies for coupons table

CREATE POLICY "Users with coupons_view permission can view coupons"
  ON coupons FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM app_users au
      JOIN role_permissions rp ON au.role_id = rp.role_id
      WHERE au.auth_user_id = auth.uid()
      AND au.is_active = true
      AND rp.permission_id = 'coupons_view'
    )
  );

CREATE POLICY "Users with coupons_manage permission can insert coupons"
  ON coupons FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM app_users au
      JOIN role_permissions rp ON au.role_id = rp.role_id
      WHERE au.auth_user_id = auth.uid()
      AND au.is_active = true
      AND rp.permission_id = 'coupons_manage'
    )
  );

CREATE POLICY "Users with coupons_manage permission can update coupons"
  ON coupons FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM app_users au
      JOIN role_permissions rp ON au.role_id = rp.role_id
      WHERE au.auth_user_id = auth.uid()
      AND au.is_active = true
      AND rp.permission_id = 'coupons_manage'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM app_users au
      JOIN role_permissions rp ON au.role_id = rp.role_id
      WHERE au.auth_user_id = auth.uid()
      AND au.is_active = true
      AND rp.permission_id = 'coupons_manage'
    )
  );

CREATE POLICY "Users with coupons_manage permission can delete coupons"
  ON coupons FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM app_users au
      JOIN role_permissions rp ON au.role_id = rp.role_id
      WHERE au.auth_user_id = auth.uid()
      AND au.is_active = true
      AND rp.permission_id = 'coupons_manage'
    )
  );

-- RLS Policies for coupon_usage table

CREATE POLICY "Users with coupons_view permission can view coupon usage"
  ON coupon_usage FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM app_users au
      JOIN role_permissions rp ON au.role_id = rp.role_id
      WHERE au.auth_user_id = auth.uid()
      AND au.is_active = true
      AND rp.permission_id = 'coupons_view'
    )
  );

CREATE POLICY "Users with orders permissions can insert coupon usage"
  ON coupon_usage FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM app_users au
      JOIN role_permissions rp ON au.role_id = rp.role_id
      WHERE au.auth_user_id = auth.uid()
      AND au.is_active = true
      AND rp.permission_id = 'orders_create'
    )
  );

-- Add updated_at trigger for coupons
CREATE OR REPLACE FUNCTION update_coupons_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_coupons_timestamp
  BEFORE UPDATE ON coupons
  FOR EACH ROW
  EXECUTE FUNCTION update_coupons_updated_at();

-- Add permissions for coupons
INSERT INTO permissions (permission_id, permission_name, permission_description, permission_category) VALUES
  ('coupons_view', 'Ver Cupones', 'Visualizar cupones de descuento', 'products'),
  ('coupons_manage', 'Gestionar Cupones', 'Crear, editar y eliminar cupones de descuento', 'products')
ON CONFLICT (permission_id) DO NOTHING;

-- Assign coupon permissions to ADMIN role
INSERT INTO role_permissions (role_id, permission_id)
VALUES
  ('ADMIN', 'coupons_view'),
  ('ADMIN', 'coupons_manage')
ON CONFLICT (role_id, permission_id) DO NOTHING;