/*
  # Create delivery drivers table

  1. New Tables
    - `delivery_drivers`
      - `id` (uuid, primary key)
      - `driver_id` (text, unique, human-readable ID)
      - `driver_name` (text, driver's full name)
      - `driver_phone` (text, contact phone number)
      - `driver_email` (text, email address)
      - `is_active` (boolean, whether driver is active)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `delivery_drivers` table
    - Add policy for authenticated users to manage delivery drivers

  3. Indexes
    - Index on driver_id for fast lookups
    - Index on driver_name for searching
    - Index on is_active for filtering active drivers
    - Index on created_at for sorting
*/

-- Create delivery_drivers table
CREATE TABLE IF NOT EXISTS delivery_drivers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id text UNIQUE NOT NULL,
  driver_name text NOT NULL,
  driver_phone text NOT NULL,
  driver_email text NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE delivery_drivers ENABLE ROW LEVEL SECURITY;

-- Create policy for authenticated users
CREATE POLICY "Users can manage delivery drivers"
  ON delivery_drivers
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS delivery_drivers_driver_id_idx ON delivery_drivers(driver_id);
CREATE INDEX IF NOT EXISTS delivery_drivers_driver_name_idx ON delivery_drivers(driver_name);
CREATE INDEX IF NOT EXISTS delivery_drivers_is_active_idx ON delivery_drivers(is_active);
CREATE INDEX IF NOT EXISTS delivery_drivers_created_at_idx ON delivery_drivers(created_at);
CREATE INDEX IF NOT EXISTS delivery_drivers_email_idx ON delivery_drivers(driver_email);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_delivery_drivers_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_delivery_drivers_updated_at
  BEFORE UPDATE ON delivery_drivers
  FOR EACH ROW
  EXECUTE FUNCTION update_delivery_drivers_updated_at();