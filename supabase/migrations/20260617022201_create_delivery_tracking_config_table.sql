CREATE TABLE IF NOT EXISTS delivery_tracking_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  app_url text NOT NULL,
  api_key text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE delivery_tracking_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_delivery_tracking_config" ON delivery_tracking_config FOR SELECT
  TO authenticated USING (true);
CREATE POLICY "insert_delivery_tracking_config" ON delivery_tracking_config FOR INSERT
  TO authenticated WITH CHECK (true);
CREATE POLICY "update_delivery_tracking_config" ON delivery_tracking_config FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_delivery_tracking_config" ON delivery_tracking_config FOR DELETE
  TO authenticated USING (true);