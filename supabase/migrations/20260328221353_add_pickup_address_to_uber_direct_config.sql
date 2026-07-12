/*
  # Add Pickup Address and Default City to Uber Direct Config

  ## Summary
  Adds warehouse/pickup address fields and a default city setting to the
  uber_direct_config table. These fields are used to pre-fill the pickup
  address when creating Uber Direct deliveries from existing orders.

  ## Changes to `uber_direct_config`
  - `pickup_street` - Pickup location street and number (e.g. "Av. Insurgentes Sur 1234")
  - `pickup_city` - Pickup location city (default: "Ciudad de Mexico")
  - `pickup_state` - Pickup location state (e.g. "CDMX")
  - `pickup_zip_code` - Pickup location postal code
  - `pickup_country` - Pickup location country code (default: "MX")
  - `default_dropoff_city` - Default city to pre-fill on customer dropoff addresses (default: "Ciudad de Mexico")

  ## Notes
  - All new fields are nullable with sensible defaults
  - Existing rows will get NULL for address fields and default values for city/country
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'uber_direct_config' AND column_name = 'pickup_street'
  ) THEN
    ALTER TABLE uber_direct_config ADD COLUMN pickup_street text NOT NULL DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'uber_direct_config' AND column_name = 'pickup_city'
  ) THEN
    ALTER TABLE uber_direct_config ADD COLUMN pickup_city text NOT NULL DEFAULT 'Ciudad de Mexico';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'uber_direct_config' AND column_name = 'pickup_state'
  ) THEN
    ALTER TABLE uber_direct_config ADD COLUMN pickup_state text NOT NULL DEFAULT 'CDMX';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'uber_direct_config' AND column_name = 'pickup_zip_code'
  ) THEN
    ALTER TABLE uber_direct_config ADD COLUMN pickup_zip_code text NOT NULL DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'uber_direct_config' AND column_name = 'pickup_country'
  ) THEN
    ALTER TABLE uber_direct_config ADD COLUMN pickup_country text NOT NULL DEFAULT 'MX';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'uber_direct_config' AND column_name = 'default_dropoff_city'
  ) THEN
    ALTER TABLE uber_direct_config ADD COLUMN default_dropoff_city text NOT NULL DEFAULT 'Ciudad de Mexico';
  END IF;
END $$;
