/*
  # Fix Invoice Number Generation Concurrency

  ## Problem
  The advisory lock `pg_advisory_xact_lock` is session-scoped in Supabase's connection pooler
  (PgBouncer in transaction mode), so two concurrent RPC calls from different clients can
  acquire the lock on different sessions and race.

  ## Solution
  Replace advisory lock with a pure row-level lock using `FOR UPDATE` on the state row.
  This is guaranteed to serialize concurrent transactions at the database level, with no
  dependency on session identity. The SELECT ... FOR UPDATE blocks until the previous
  UPDATE commits, making the increment atomic.

  ## Changes
  - Rebuild `generate_next_invoice_number()` using only `FOR UPDATE` row locking
  - Remove `pg_advisory_xact_lock` which was unreliable in pooled connections
*/

CREATE OR REPLACE FUNCTION generate_next_invoice_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_yr   INTEGER;
  next_counter INTEGER;
  state_year   INTEGER;
  state_counter INTEGER;
BEGIN
  current_yr := EXTRACT(YEAR FROM NOW())::INTEGER;

  -- Lock the single state row for the duration of this transaction.
  -- Any concurrent call will block here until we commit, making this atomic.
  SELECT current_year, current_counter
  INTO state_year, state_counter
  FROM invoice_number_state
  WHERE id = 1
  FOR UPDATE;

  -- If no state row exists yet, create it (shouldn't happen after migration)
  IF NOT FOUND THEN
    INSERT INTO invoice_number_state (id, current_year, current_counter)
    VALUES (1, current_yr, 0);
    state_year   := current_yr;
    state_counter := 0;
  END IF;

  -- Reset counter when year rolls over
  IF state_year <> current_yr THEN
    state_counter := 0;
  END IF;

  next_counter := state_counter + 1;

  UPDATE invoice_number_state
  SET current_year    = current_yr,
      current_counter = next_counter
  WHERE id = 1;

  RETURN current_yr || '-' || LPAD(next_counter::TEXT, 3, '0');
END;
$$;
