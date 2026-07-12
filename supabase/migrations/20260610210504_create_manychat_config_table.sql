CREATE TABLE IF NOT EXISTS manychat_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  api_token text NOT NULL,
  environment text NOT NULL DEFAULT 'production' CHECK (environment IN ('sandbox', 'production')),
  default_phone_field text DEFAULT 'phone',
  default_email_field text DEFAULT 'email',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE manychat_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_manychat_config" ON manychat_config FOR SELECT
  TO authenticated USING (true);
CREATE POLICY "insert_manychat_config" ON manychat_config FOR INSERT
  TO authenticated WITH CHECK (true);
CREATE POLICY "update_manychat_config" ON manychat_config FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_manychat_config" ON manychat_config FOR DELETE
  TO authenticated USING (true);