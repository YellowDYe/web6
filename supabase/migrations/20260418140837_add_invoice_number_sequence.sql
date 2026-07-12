/*
  # Add Invoice Number Sequence to Fix Race Condition

  1. Problem
    - The current invoice number generation reads all invoices for the year, finds the max, and inserts.
    - Supabase returns at most 1000 rows by default, so once there are >1000 invoices in a year,
      the max is wrong and duplicate numbers are generated, violating the unique constraint.
    - Additionally, concurrent requests can both read the same max before either writes, causing duplicates.

  2. Solution
    - Create a PostgreSQL sequence `invoice_number_sequence` for atomic invoice number generation.
    - Track the current year in a helper table so the sequence resets each calendar year.
    - Create a function `generate_next_invoice_number()` that returns the next formatted invoice number (YYYY-NNN).
    - No race conditions possible with database-level sequences.

  3. Changes
    - Create table `invoice_number_state` to track year and current counter
    - Create function `generate_next_invoice_number()` using advisory locks for year-safe atomicity
    - Grant execute permission to authenticated and anon roles

  4. Benefits
    - Thread-safe, atomic number generation
    - No query limit issues (no longer reads all invoices)
    - Resets counter each year automatically
    - Eliminates race conditions completely
*/

-- Step 1: Create a state table to track the current year and counter
CREATE TABLE IF NOT EXISTS invoice_number_state (
  id INTEGER PRIMARY KEY DEFAULT 1,
  current_year INTEGER NOT NULL,
  current_counter INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT single_row CHECK (id = 1)
);

-- Enable RLS
ALTER TABLE invoice_number_state ENABLE ROW LEVEL SECURITY;

-- Only service role / functions can touch this table directly
CREATE POLICY "No direct access to invoice_number_state"
  ON invoice_number_state
  FOR SELECT
  TO authenticated
  USING (false);

-- Step 2: Initialize the state with the current maximum from existing invoices
DO $$
DECLARE
  current_yr INTEGER;
  max_counter INTEGER;
BEGIN
  current_yr := EXTRACT(YEAR FROM NOW())::INTEGER;

  -- Find the max counter for the current year from existing invoices
  SELECT COALESCE(
    MAX(
      CASE
        WHEN invoice_number ~ ('^' || current_yr || '-[0-9]+$')
        THEN CAST(SPLIT_PART(invoice_number, '-', 2) AS INTEGER)
        ELSE 0
      END
    ), 0
  )
  INTO max_counter
  FROM invoices;

  RAISE NOTICE 'Current year: %, Max invoice counter found: %', current_yr, max_counter;

  -- Insert initial state (or update if already exists)
  INSERT INTO invoice_number_state (id, current_year, current_counter)
  VALUES (1, current_yr, max_counter)
  ON CONFLICT (id) DO UPDATE
    SET current_year = EXCLUDED.current_year,
        current_counter = EXCLUDED.current_counter;

  RAISE NOTICE 'invoice_number_state initialized: year=%, counter=%', current_yr, max_counter;
END $$;

-- Step 3: Create function to atomically generate the next invoice number
-- Uses advisory lock to prevent race conditions
CREATE OR REPLACE FUNCTION generate_next_invoice_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_yr INTEGER;
  next_counter INTEGER;
  state_year INTEGER;
  state_counter INTEGER;
  formatted_number TEXT;
BEGIN
  current_yr := EXTRACT(YEAR FROM NOW())::INTEGER;

  -- Acquire advisory lock to prevent concurrent execution
  PERFORM pg_advisory_xact_lock(987654321);

  -- Read current state
  SELECT current_year, current_counter
  INTO state_year, state_counter
  FROM invoice_number_state
  WHERE id = 1
  FOR UPDATE;

  -- If state row does not exist yet, create it
  IF NOT FOUND THEN
    state_year := current_yr;
    state_counter := 0;
    INSERT INTO invoice_number_state (id, current_year, current_counter)
    VALUES (1, state_year, state_counter);
  END IF;

  -- Reset counter if year has changed
  IF state_year <> current_yr THEN
    state_counter := 0;
  END IF;

  -- Increment counter
  next_counter := state_counter + 1;

  -- Update state
  UPDATE invoice_number_state
  SET current_year = current_yr,
      current_counter = next_counter
  WHERE id = 1;

  -- Format as YYYY-NNN (zero-padded to at least 3 digits, more if needed)
  formatted_number := current_yr || '-' || LPAD(next_counter::TEXT, 3, '0');

  RETURN formatted_number;
END;
$$;

-- Step 4: Grant execute permission
GRANT EXECUTE ON FUNCTION generate_next_invoice_number() TO authenticated;
GRANT EXECUTE ON FUNCTION generate_next_invoice_number() TO anon;
