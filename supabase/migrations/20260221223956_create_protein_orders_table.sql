/*
  # Create protein_orders table

  ## Summary
  Creates a table to track customer protein plan orders placed through the website.

  ## New Tables
  - `protein_orders`
    - `id` (uuid, primary key) - unique record identifier
    - `order_id` (uuid, nullable) - optional link to parent order if ordered together with a meal plan
    - `customer_id` (text) - customer identifier
    - `protein_plan_id` (uuid) - reference to the protein_plans table
    - `protein_plan_name` (text) - snapshot of plan name at time of order
    - `quantity` (integer) - number of units ordered
    - `unit_price` (numeric) - price per unit at time of order
    - `total_price` (numeric) - quantity * unit_price
    - `status` (text) - order status: pending, confirmed, delivered, cancelled
    - `created_at` (timestamptz)
    - `updated_at` (timestamptz)

  ## Security
  - RLS enabled on protein_orders
  - Authenticated users (admin staff) can select, insert, update, delete
  - Anonymous insert allowed for order submission (customer checkout uses anon key)
*/

CREATE TABLE IF NOT EXISTS protein_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NULL,
  customer_id text NOT NULL DEFAULT '',
  protein_plan_id uuid NOT NULL,
  protein_plan_name text NOT NULL DEFAULT '',
  quantity integer NOT NULL DEFAULT 1,
  unit_price numeric(10,2) NOT NULL DEFAULT 0,
  total_price numeric(10,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE protein_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can select protein orders"
  ON protein_orders FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert protein orders"
  ON protein_orders FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Anon can insert protein orders"
  ON protein_orders FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update protein orders"
  ON protein_orders FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete protein orders"
  ON protein_orders FOR DELETE
  TO authenticated
  USING (true);

CREATE INDEX IF NOT EXISTS protein_orders_customer_id_idx ON protein_orders(customer_id);
CREATE INDEX IF NOT EXISTS protein_orders_order_id_idx ON protein_orders(order_id);
CREATE INDEX IF NOT EXISTS protein_orders_protein_plan_id_idx ON protein_orders(protein_plan_id);
