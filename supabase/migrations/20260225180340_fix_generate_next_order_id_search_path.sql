/*
  # Fix generate_next_order_id search path bug

  ## Problem
  The function `generate_next_order_id` was created with `SET search_path TO ''`
  (empty string) for security, but the sequence reference `orders_id_sequence`
  was not schema-qualified. With an empty search_path, PostgreSQL cannot resolve
  unqualified object names, causing a "relation does not exist" error at runtime.

  ## Fix
  Change `nextval('orders_id_sequence')` to `nextval('public.orders_id_sequence')`
  so the sequence is fully qualified and resolves correctly regardless of search_path.

  ## Security
  The `SECURITY DEFINER` and `SET search_path TO ''` settings are preserved.
*/

CREATE OR REPLACE FUNCTION public.generate_next_order_id()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  next_num INTEGER;
  next_order_id TEXT;
BEGIN
  next_num := nextval('public.orders_id_sequence');
  next_order_id := 'O' || next_num;
  RETURN next_order_id;
END;
$$;
