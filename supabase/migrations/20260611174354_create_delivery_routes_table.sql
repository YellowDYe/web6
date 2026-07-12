-- Revert: drop route/time columns from orders table
DROP INDEX IF EXISTS idx_orders_driver_route_sequence;
ALTER TABLE orders DROP COLUMN IF EXISTS route_sequence;
ALTER TABLE orders DROP COLUMN IF EXISTS delivery_time_start;
ALTER TABLE orders DROP COLUMN IF EXISTS delivery_time_end;

-- Create dedicated delivery_routes table
CREATE TABLE delivery_routes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id text NOT NULL REFERENCES orders(order_id),
  driver_id text,
  delivery_date date NOT NULL,
  route_sequence integer,
  delivery_time_start text,
  delivery_time_end text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE (order_id, delivery_date)
);

-- Index for efficient route queries by driver and date
CREATE INDEX idx_delivery_routes_driver_date_seq
  ON delivery_routes (driver_id, delivery_date, route_sequence)
  WHERE driver_id IS NOT NULL;

-- Enable RLS
ALTER TABLE delivery_routes ENABLE ROW LEVEL SECURITY;

-- RLS policies for authenticated users
CREATE POLICY "select_delivery_routes" ON delivery_routes FOR SELECT
  TO authenticated USING (true);
CREATE POLICY "insert_delivery_routes" ON delivery_routes FOR INSERT
  TO authenticated WITH CHECK (true);
CREATE POLICY "update_delivery_routes" ON delivery_routes FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_delivery_routes" ON delivery_routes FOR DELETE
  TO authenticated USING (true);
