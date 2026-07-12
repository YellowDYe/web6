/*
  # Create email configuration table

  1. New Tables
    - `email_configuration`
      - `id` (uuid, primary key)
      - `config_key` (text, unique) - Configuration key (e.g., 'mailgun_api_key', 'mailgun_domain')
      - `config_value` (text) - Configuration value
      - `config_description` (text) - Description of what this config does
      - `is_encrypted` (boolean) - Whether the value should be treated as sensitive
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `email_configuration` table
    - Add policy for authenticated users to manage email configuration

  3. Initial Data
    - Insert default Mailgun configuration entries
*/

CREATE TABLE IF NOT EXISTS email_configuration (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  config_key text UNIQUE NOT NULL,
  config_value text NOT NULL DEFAULT '',
  config_description text NOT NULL DEFAULT '',
  is_encrypted boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE email_configuration ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage email configuration"
  ON email_configuration
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_email_configuration_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_email_configuration_updated_at
  BEFORE UPDATE ON email_configuration
  FOR EACH ROW
  EXECUTE FUNCTION update_email_configuration_updated_at();

-- Insert default configuration values
INSERT INTO email_configuration (config_key, config_value, config_description, is_encrypted) VALUES
  ('mailgun_api_key', '89d454125b61209051ce5f246fa930c3-16bc1610-2e2f39ed', 'Mailgun API key for sending emails', true),
  ('mailgun_domain', 'mg.holadieta.mx', 'Mailgun domain for sending emails', false),
  ('mailgun_base_url', 'https://api.mailgun.net/v3', 'Mailgun API base URL', false)
ON CONFLICT (config_key) DO NOTHING;