/*
# Add delivery_order_id Column to Delivery Tracking Submissions

1. Modified Tables
  - `delivery_tracking_submissions`
    - `delivery_order_id` (text, nullable) - Deterministic unique identifier per delivery instance
      sent to the Hola Entregas API for idempotent create/update behavior.
      Format: "{order_id}_{delivery_date}" or "{order_id}_{delivery_date}_{family_member_id}"

2. Indexes
  - Unique index on `delivery_order_id` (WHERE NOT NULL) to enforce one submission per delivery instance
  - Regular index for fast lookups by delivery_order_id

3. Important Notes
  - Existing rows will have NULL delivery_order_id (backfilled separately)
  - New submissions will always populate this field
  - The Hola Entregas API uses this field for idempotency: same delivery_order_id = update, new = create
*/

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'delivery_tracking_submissions' AND column_name = 'delivery_order_id'
  ) THEN
    ALTER TABLE delivery_tracking_submissions ADD COLUMN delivery_order_id text;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_dt_submissions_delivery_order_id_unique
  ON delivery_tracking_submissions(delivery_order_id)
  WHERE delivery_order_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_dt_submissions_delivery_order_id
  ON delivery_tracking_submissions(delivery_order_id)
  WHERE delivery_order_id IS NOT NULL;