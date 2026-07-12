/*
  # Add pickup_number, pickup_colonia, pickup_delegacion to uber_direct_config

  ## Summary
  Splits the pickup address into proper structured fields that match the customer
  address column naming convention used in delivery_orders.

  ## New Columns on `uber_direct_config`
  - `pickup_number` - Street number of the pickup address (e.g. "1234")
  - `pickup_colonia` - Neighborhood/colonia of the pickup address (e.g. "Del Valle")
  - `pickup_delegacion` - Borough/delegacion of the pickup address (e.g. "Benito Juarez")

  ## Notes
  - All columns nullable with empty string default
  - Existing rows will get empty string for all new fields
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'uber_direct_config' AND column_name = 'pickup_number'
  ) THEN
    ALTER TABLE uber_direct_config ADD COLUMN pickup_number text NOT NULL DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'uber_direct_config' AND column_name = 'pickup_colonia'
  ) THEN
    ALTER TABLE uber_direct_config ADD COLUMN pickup_colonia text NOT NULL DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'uber_direct_config' AND column_name = 'pickup_delegacion'
  ) THEN
    ALTER TABLE uber_direct_config ADD COLUMN pickup_delegacion text NOT NULL DEFAULT '';
  END IF;
END $$;
