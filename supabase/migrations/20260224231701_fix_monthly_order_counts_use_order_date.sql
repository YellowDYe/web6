/*
  # Fix get_monthly_order_counts RPC to use order_date

  ## Changes
  - Updates the `get_monthly_order_counts` function to use `order_date` (the actual
    business date of the order) instead of `created_at` (the record creation timestamp)
  - This ensures the monthly chart accurately reflects when orders were placed,
    not when the database row was inserted

  ## Affected Functions
  - `get_monthly_order_counts(months_back integer)`: Updated date field reference
*/

CREATE OR REPLACE FUNCTION get_monthly_order_counts(months_back integer DEFAULT 11)
RETURNS TABLE(year integer, month integer, order_count bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    EXTRACT(YEAR FROM order_date)::integer AS year,
    EXTRACT(MONTH FROM order_date)::integer AS month,
    COUNT(*)::bigint AS order_count
  FROM orders
  WHERE order_date >= date_trunc('month', CURRENT_DATE - (months_back || ' months')::interval)
    AND order_date < date_trunc('month', CURRENT_DATE) + interval '1 month'
  GROUP BY
    EXTRACT(YEAR FROM order_date),
    EXTRACT(MONTH FROM order_date)
  ORDER BY
    year, month;
END;
$$;
