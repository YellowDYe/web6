/*
  # Add delivery date and order notes to orders

  1. New Columns
    - `delivery_date` (date, nullable) - Desired delivery date for the order
    - `order_notes` (text, nullable) - Additional notes for the order

  2. Changes
    - Add delivery_date column to orders table
    - Add order_notes column to orders table
    - Both fields are nullable for backward compatibility
*/

DO $$
BEGIN
  -- Add delivery_date column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'delivery_date'
  ) THEN
    ALTER TABLE orders ADD COLUMN delivery_date date;
  END IF;

  -- Add order_notes column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'order_notes'
  ) THEN
    ALTER TABLE orders ADD COLUMN order_notes text;
  END IF;
END $$;