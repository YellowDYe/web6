/*
  # Fix Shipday Submissions Delete Policy and Add Unique Constraint

  1. Security Changes
    - Add DELETE policy for authenticated users on shipday_submissions table
    - This allows users to delete their submission records

  2. Data Integrity
    - Add unique constraint to prevent duplicate success records for same order/date
    - This prevents the system from recording multiple successful submissions
    
  3. Important Notes
    - The unique constraint only applies to successful submissions
    - Failed submissions can still have multiple records for debugging purposes
*/

-- Add DELETE policy for shipday_submissions
CREATE POLICY "Authenticated users can delete shipday submissions"
  ON shipday_submissions
  FOR DELETE
  TO authenticated
  USING (true);

-- Create a unique partial index to prevent duplicate successful submissions
-- This only prevents duplicates where submission_status = 'success'
CREATE UNIQUE INDEX IF NOT EXISTS idx_shipday_submissions_unique_success
  ON shipday_submissions (order_id, delivery_date)
  WHERE submission_status = 'success' AND shipday_order_id IS NOT NULL;

-- Clean up duplicate successful submissions, keeping only the most recent one
DO $$
DECLARE
  duplicate_record RECORD;
  records_to_keep INTEGER;
BEGIN
  -- For each order_id + delivery_date combination that has multiple success records
  FOR duplicate_record IN
    SELECT order_id, delivery_date, COUNT(*) as count
    FROM shipday_submissions
    WHERE submission_status = 'success' AND shipday_order_id IS NOT NULL
    GROUP BY order_id, delivery_date
    HAVING COUNT(*) > 1
  LOOP
    -- Delete all but the most recent successful submission
    DELETE FROM shipday_submissions
    WHERE id IN (
      SELECT id
      FROM shipday_submissions
      WHERE order_id = duplicate_record.order_id
        AND delivery_date = duplicate_record.delivery_date
        AND submission_status = 'success'
        AND shipday_order_id IS NOT NULL
      ORDER BY submitted_at DESC
      OFFSET 1  -- Keep the most recent one
    );
    
    RAISE NOTICE 'Cleaned up % duplicate records for order % on date %',
      duplicate_record.count - 1,
      duplicate_record.order_id,
      duplicate_record.delivery_date;
  END LOOP;
END $$;