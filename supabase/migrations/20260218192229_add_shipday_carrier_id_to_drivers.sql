/*
  # Add Shipday Carrier ID to Delivery Drivers

  ## Summary
  Adds Shipday integration fields to the delivery_drivers table to track
  which local drivers are synced with Shipday carrier records.

  ## Changes
  - `delivery_drivers` table:
    - New column `shipday_carrier_id` (integer, nullable) - Stores the numeric carrier ID
      returned by the Shipday API after a carrier is created. NULL means not yet synced.
    - New column `shipday_synced_at` (timestamptz, nullable) - Timestamp of the last
      successful sync with Shipday.

  ## Notes
  - Both columns are nullable to preserve compatibility with existing driver records.
  - The shipday_carrier_id must be unique when set (two local drivers cannot share
    the same Shipday carrier).
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'delivery_drivers' AND column_name = 'shipday_carrier_id'
  ) THEN
    ALTER TABLE delivery_drivers ADD COLUMN shipday_carrier_id integer NULL;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'delivery_drivers' AND column_name = 'shipday_synced_at'
  ) THEN
    ALTER TABLE delivery_drivers ADD COLUMN shipday_synced_at timestamptz NULL;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints tc
    JOIN information_schema.constraint_column_usage ccu
      ON tc.constraint_name = ccu.constraint_name
    WHERE tc.constraint_type = 'UNIQUE'
      AND tc.table_name = 'delivery_drivers'
      AND ccu.column_name = 'shipday_carrier_id'
  ) THEN
    ALTER TABLE delivery_drivers
      ADD CONSTRAINT delivery_drivers_shipday_carrier_id_unique UNIQUE (shipday_carrier_id);
  END IF;
END $$;
