/*
  # Add Monthly Orders Aggregation Function

  1. Problem
    - Dashboard monthly chart query hits Supabase's 1000-row default limit
    - With 1097+ orders, the chart misses orders beyond row 1000
    - Client-side aggregation is inefficient for large datasets

  2. Solution
    - Create a PostgreSQL function to aggregate orders by month server-side
    - Use native date_trunc and GROUP BY for efficient counting
    - Returns only the aggregated monthly counts (12 rows max)
    - No row limit issues since we're returning aggregated data

  3. Benefits
    - Scales to any number of orders
    - Much faster performance (aggregation done in database)
    - No client-side processing needed
    - Always accurate counts
*/

-- Create function to get monthly order counts for the last 12 months
CREATE OR REPLACE FUNCTION get_monthly_order_counts(
  months_back integer DEFAULT 11
)
RETURNS TABLE (
  year integer,
  month integer,
  order_count bigint
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    EXTRACT(YEAR FROM created_at)::integer AS year,
    EXTRACT(MONTH FROM created_at)::integer AS month,
    COUNT(*)::bigint AS order_count
  FROM orders
  WHERE created_at >= date_trunc('month', CURRENT_DATE - (months_back || ' months')::interval)
    AND created_at < date_trunc('month', CURRENT_DATE) + interval '1 month'
  GROUP BY
    EXTRACT(YEAR FROM created_at),
    EXTRACT(MONTH FROM created_at)
  ORDER BY
    year, month;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- Grant execute permission to authenticated and anon users
GRANT EXECUTE ON FUNCTION get_monthly_order_counts(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION get_monthly_order_counts(integer) TO anon;

-- Add helpful comment
COMMENT ON FUNCTION get_monthly_order_counts IS 'Returns order counts grouped by month for the last N months. Default is last 12 months including current month.';
