/*
  # Create CRM Cohort Resolution Function

  ## Overview
  Creates a database function that resolves a cohort definition (include/exclude weeks)
  into a list of matching customers. This is used by the CRM campaign system to determine
  which customers should receive a message.

  ## Logic
  - Finds customers who have order_weeks in ANY of the `include_weeks`
  - Excludes customers who have order_weeks in ANY of the `exclude_weeks`
  - Returns customer details needed for ManyChat matching (name, phone, email)

  ## Functions
  - `resolve_crm_cohort(filter_rules jsonb)` - Returns matching customer rows
  - `count_crm_cohort(filter_rules jsonb)` - Returns count only (for preview)

  ## Parameters
  - `filter_rules`: JSONB object with:
    - `include_weeks`: text[] - Week IDs the customer must have orders in (OR logic)
    - `exclude_weeks`: text[] - Week IDs the customer must NOT have orders in (AND logic)
*/

-- Main resolution function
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
  -- Extract week arrays from filter rules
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
    c.country_code
  FROM customers c
  WHERE
    -- Customer has orders in at least one of the include_weeks
    (array_length(v_include_weeks, 1) IS NULL OR EXISTS (
      SELECT 1 FROM order_weeks ow
      JOIN orders o ON o.order_id = ow.order_id
      WHERE o.customer_id = c.customer_id
        AND ow.week_id = ANY(v_include_weeks)
    ))
    -- Customer does NOT have orders in any of the exclude_weeks
    AND (array_length(v_exclude_weeks, 1) IS NULL OR NOT EXISTS (
      SELECT 1 FROM order_weeks ow
      JOIN orders o ON o.order_id = ow.order_id
      WHERE o.customer_id = c.customer_id
        AND ow.week_id = ANY(v_exclude_weeks)
    ))
  ORDER BY c.customer_name, c.customer_lastname;
END;
$$;

-- Count-only function for preview
CREATE OR REPLACE FUNCTION count_crm_cohort(filter_rules jsonb)
RETURNS bigint
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_include_weeks text[];
  v_exclude_weeks text[];
  v_count bigint;
BEGIN
  SELECT COALESCE(
    ARRAY(SELECT jsonb_array_elements_text(filter_rules->'include_weeks')),
    ARRAY[]::text[]
  ) INTO v_include_weeks;

  SELECT COALESCE(
    ARRAY(SELECT jsonb_array_elements_text(filter_rules->'exclude_weeks')),
    ARRAY[]::text[]
  ) INTO v_exclude_weeks;

  SELECT COUNT(DISTINCT c.customer_id) INTO v_count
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
    ));

  RETURN v_count;
END;
$$;

-- Grant execute to authenticated
GRANT EXECUTE ON FUNCTION resolve_crm_cohort(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION count_crm_cohort(jsonb) TO authenticated;
