/*
  # Create Shipday Order Submissions Tracking Table

  1. New Tables
    - `shipday_submissions`
      - `id` (uuid, primary key) - Unique identifier for the submission record
      - `order_id` (text) - Reference to the internal order
      - `delivery_date` (date) - The delivery date for this submission
      - `shipday_order_id` (integer) - The order ID returned by Shipday API
      - `shipday_order_number` (text) - The order number in Shipday
      - `submission_status` (text) - Status: 'pending', 'success', 'failed'
      - `api_response` (jsonb) - Full API response from Shipday
      - `error_message` (text) - Error message if submission failed
      - `submitted_at` (timestamptz) - When the order was submitted to Shipday
      - `created_at` (timestamptz) - Record creation timestamp
      - `updated_at` (timestamptz) - Record update timestamp

  2. Security
    - Enable RLS on `shipday_submissions` table
    - Add policy for authenticated users to read their submissions
    - Add policy for authenticated users to create submissions
    - Add policy for authenticated users to update submissions

  3. Indexes
    - Index on order_id for quick lookup
    - Index on delivery_date for date-based queries
    - Index on submission_status for filtering
*/

-- Create shipday_submissions table
CREATE TABLE IF NOT EXISTS shipday_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id text NOT NULL,
  delivery_date date NOT NULL,
  shipday_order_id integer,
  shipday_order_number text,
  submission_status text NOT NULL DEFAULT 'pending' CHECK (submission_status IN ('pending', 'success', 'failed')),
  api_response jsonb,
  error_message text,
  submitted_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_shipday_submissions_order_id ON shipday_submissions(order_id);
CREATE INDEX IF NOT EXISTS idx_shipday_submissions_delivery_date ON shipday_submissions(delivery_date);
CREATE INDEX IF NOT EXISTS idx_shipday_submissions_status ON shipday_submissions(submission_status);
CREATE INDEX IF NOT EXISTS idx_shipday_submissions_submitted_at ON shipday_submissions(submitted_at DESC);

-- Enable Row Level Security
ALTER TABLE shipday_submissions ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Authenticated users can view shipday submissions"
  ON shipday_submissions
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create shipday submissions"
  ON shipday_submissions
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update shipday submissions"
  ON shipday_submissions
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Add comment to table
COMMENT ON TABLE shipday_submissions IS 'Tracks order submissions to Shipday API for delivery management';
