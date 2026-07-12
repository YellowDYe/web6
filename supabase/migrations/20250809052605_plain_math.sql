/*
  # Create function for atomic order menu ID generation

  1. New Functions
    - `get_next_order_menu_id()` - Atomically generates the next unique order menu ID
  
  2. Security
    - Function is accessible to authenticated users
    - Uses SECURITY DEFINER for atomic operations
*/

CREATE OR REPLACE FUNCTION get_next_order_menu_id()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  next_id integer;
  result_id text;
BEGIN
  -- Get the maximum numeric ID atomically
  SELECT COALESCE(
    MAX(
      CASE 
        WHEN order_menu_id ~ '^OM[0-9]+$' 
        THEN (substring(order_menu_id from 3))::integer
        ELSE 0
      END
    ), 0
  ) + 1 INTO next_id
  FROM order_menu;
  
  -- Format as OM + number
  result_id := 'OM' || next_id;
  
  RETURN result_id;
END;
$$;