/*
  # Create Delivery Tracking Submissions Table

  1. New Tables
    - `delivery_tracking_submissions`
      - `id` (uuid, primary key)
      - `order_id` (text) - Reference to the internal order
      - `delivery_date` (date) - The delivery date for this submission
      - `tracking_order_id` (text) - The order ID returned by the Delivery Tracking API
      - `submission_status` (text) - Status: 'pending', 'success', 'failed'
      - `api_response` (jsonb) - Full API response
      - `error_message` (text) - Error message if submission failed
      - `submitted_at` (timestamptz)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS
    - Policies for authenticated users (SELECT, INSERT, UPDATE, DELETE)

  3. Indexes
    - order_id, delivery_date, submission_status
*/

CREATE TABLE IF NOT EXISTS delivery_tracking_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id text NOT NULL,
  delivery_date date NOT NULL,
  tracking_order_id text,
  submission_status text NOT NULL DEFAULT 'pending' CHECK (submission_status IN ('pending', 'success', 'failed')),
  api_response jsonb,
  error_message text,
  submitted_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_dt_submissions_order_id ON delivery_tracking_submissions(order_id);
CREATE INDEX IF NOT EXISTS idx_dt_submissions_delivery_date ON delivery_tracking_submissions(delivery_date);
CREATE INDEX IF NOT EXISTS idx_dt_submissions_status ON delivery_tracking_submissions(submission_status);
CREATE INDEX IF NOT EXISTS idx_dt_submissions_submitted_at ON delivery_tracking_submissions(submitted_at DESC);

ALTER TABLE delivery_tracking_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_delivery_tracking_submissions"
  ON delivery_tracking_submissions FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "insert_delivery_tracking_submissions"
  ON delivery_tracking_submissions FOR INSERT
  TO authenticated WITH CHECK (true);

CREATE POLICY "update_delivery_tracking_submissions"
  ON delivery_tracking_submissions FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "delete_delivery_tracking_submissions"
  ON delivery_tracking_submissions FOR DELETE
  TO authenticated USING (true);
