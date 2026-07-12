/*
  # Create invoices table

  1. New Tables
    - `invoices`
      - `id` (uuid, primary key)
      - `invoice_id` (text, unique)
      - `order_id` (text, foreign key to orders)
      - `invoice_number` (text, unique)
      - `invoice_date` (date)
      - `customer_name` (text)
      - `customer_email` (text)
      - `subtotal` (numeric)
      - `tax_amount` (numeric)
      - `total_amount` (numeric)
      - `invoice_summary` (text)
      - `invoice_status` (text with check constraint)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `invoices` table
    - Add policy for authenticated users to manage invoices

  3. Indexes
    - Add indexes for performance on commonly queried fields
*/

CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id text UNIQUE NOT NULL,
  order_id text NOT NULL,
  invoice_number text UNIQUE NOT NULL,
  invoice_date date DEFAULT CURRENT_DATE,
  customer_name text NOT NULL DEFAULT '',
  customer_email text NOT NULL DEFAULT '',
  subtotal numeric(10,2) NOT NULL DEFAULT 0,
  tax_amount numeric(10,2) NOT NULL DEFAULT 0,
  total_amount numeric(10,2) NOT NULL DEFAULT 0,
  invoice_summary text NOT NULL DEFAULT '',
  invoice_status text NOT NULL DEFAULT 'draft',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add check constraint for invoice status
ALTER TABLE invoices ADD CONSTRAINT invoices_status_check 
CHECK (invoice_status = ANY (ARRAY['draft'::text, 'sent'::text, 'paid'::text, 'cancelled'::text]));

-- Add foreign key constraint
ALTER TABLE invoices ADD CONSTRAINT invoices_order_id_fkey 
FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE;

-- Enable RLS
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

-- Create policy for authenticated users
CREATE POLICY "Users can manage invoices"
  ON invoices
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Add indexes for performance
CREATE INDEX invoices_order_id_idx ON invoices USING btree (order_id);
CREATE INDEX invoices_invoice_number_idx ON invoices USING btree (invoice_number);
CREATE INDEX invoices_customer_email_idx ON invoices USING btree (customer_email);
CREATE INDEX invoices_created_at_idx ON invoices USING btree (created_at);
CREATE INDEX invoices_invoice_date_idx ON invoices USING btree (invoice_date);

-- Create trigger for updated_at
CREATE TRIGGER update_invoices_updated_at
  BEFORE UPDATE ON invoices
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();