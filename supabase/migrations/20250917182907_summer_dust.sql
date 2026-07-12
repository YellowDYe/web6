/*
  # Create delivery zones table

  1. New Tables
    - `delivery_zones`
      - `id` (uuid, primary key)
      - `delivery_zone_id` (text, unique)
      - `postal_code` (text, required)
      - `neighborhood` (text, required)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `delivery_zones` table
    - Add policy for authenticated users to manage delivery zones

  3. Indexes
    - Index on postal_code for efficient lookups
    - Index on neighborhood for search functionality
*/

-- Create delivery zones table
CREATE TABLE IF NOT EXISTS public.delivery_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_zone_id text UNIQUE NOT NULL,
  postal_code text NOT NULL,
  neighborhood text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.delivery_zones ENABLE ROW LEVEL SECURITY;

-- Create policy for authenticated users
CREATE POLICY "Users can manage delivery zones"
  ON public.delivery_zones
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS delivery_zones_postal_code_idx 
ON public.delivery_zones(postal_code);

CREATE INDEX IF NOT EXISTS delivery_zones_neighborhood_idx 
ON public.delivery_zones(neighborhood);

CREATE INDEX IF NOT EXISTS delivery_zones_created_at_idx 
ON public.delivery_zones(created_at);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_delivery_zones_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_delivery_zones_updated_at
  BEFORE UPDATE ON public.delivery_zones
  FOR EACH ROW
  EXECUTE FUNCTION update_delivery_zones_updated_at();