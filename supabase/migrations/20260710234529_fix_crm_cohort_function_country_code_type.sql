/*
  Fix resolve_crm_cohort function: cast country_code from varchar to text
  to match the RETURNS TABLE declaration.
*/

CREATE OR REPLACE FUNCTION resolve_crm_cohort(filter_rules jsonb)
RETURNS TABLE(
  customer_id text,
  customer_name text,
  customer_lastname text,
  customer_email text,
  customer_phone text,
  country_code text
)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_include_weeks text[];
  v_exclude_weeks text[];
BEGIN
  SELECT COALESCE(
    ARRAY(SELECT jsonb_array_elements_text(filter_rules->'include_weeks')),
    ARRAY[]::text[]
  ) INTO v_include_weeks;

  SELECT COALESCE(
    ARRAY(SELECT jsonb_array_elements_text(filter_rules->'exclude_weeks')),
    ARRAY[]::text[]
  ) INTO v_exclude_weeks;

  RETURN QUERY
  SELECT DISTINCT
    c.customer_id,
    c.customer_name,
    c.customer_lastname,
    c.customer_email,
    c.customer_phone,
    c.country_code::text
  FROM customers c
  WHERE
    (array_length(v_include_weeks, 1) IS NULL OR EXISTS (
      SELECT 1 FROM order_weeks ow
      JOIN orders o ON o.order_id = ow.order_id
      WHERE o.customer_id = c.customer_id
        AND ow.week_id = ANY(v_include_weeks)
    ))
    AND (array_length(v_exclude_weeks, 1) IS NULL OR NOT EXISTS (
      SELECT 1 FROM order_weeks ow
      JOIN orders o ON o.order_id = ow.order_id
      WHERE o.customer_id = c.customer_id
        AND ow.week_id = ANY(v_exclude_weeks)
    ))
  ORDER BY c.customer_name, c.customer_lastname;
END;
$$;
