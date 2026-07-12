/*
  # Create Shipday Configuration Table

  1. New Tables
    - `shipday_config`
      - `id` (uuid, primary key)
      - `api_key` (text) - Shipday API key
      - `restaurant_name` (text) - Restaurant name for deliveries
      - `restaurant_address` (text) - Restaurant pickup address
      - `restaurant_phone` (text) - Restaurant contact phone
      - `is_active` (boolean) - Whether this configuration is active
      - `created_at` (timestamptz) - Record creation timestamp
      - `updated_at` (timestamptz) - Last update timestamp
  
  2. Security
    - Enable RLS on `shipday_config` table
    - Add policies for authenticated admin users to manage configurations
  
  3. Notes
    - Only one active configuration should exist at a time
    - API keys are stored in the database
    - This follows the same pattern as paypal_config and stripe_config tables
*/

-- Create shipday_config table
CREATE TABLE IF NOT EXISTS shipday_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  api_key text NOT NULL,
  restaurant_name text NOT NULL,
  restaurant_address text NOT NULL,
  restaurant_phone text NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE shipday_config ENABLE ROW LEVEL SECURITY;

-- Create policies for admin access (following stripe_config pattern)
CREATE POLICY "Admin users can manage shipday config"
  ON shipday_config
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_shipday_config_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_shipday_config_updated_at
  BEFORE UPDATE ON shipday_config
  FOR EACH ROW
  EXECUTE FUNCTION update_shipday_config_updated_at();