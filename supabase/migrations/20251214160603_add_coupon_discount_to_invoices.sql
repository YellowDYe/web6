/*
  # Add coupon_discount_amount to invoices table

  1. Changes
    - Add `coupon_discount_amount` column to `invoices` table
    - This column stores the discount amount applied from coupon codes
    - The coupon discount is applied after taxes but before custom discounts

  2. Details
    - Column type: numeric(10,2) to match other monetary amounts
    - Default value: 0 (no coupon discount)
    - Non-nullable with check constraint for non-negative values
    - Create index on `coupon_discount_amount` for queries filtering by coupon discounts

  3. Calculation Order
    - Items subtotal - plan discounts = subtotal before tax
    - Add item tax + delivery + delivery tax = total before coupon
    - Apply coupon discount (this new column)
    - Apply custom discount
    - Result = final total

  4. Notes
    - Existing invoices will have coupon_discount_amount set to 0 by default
    - Coupon discounts are applied after all taxes are calculated
    - This aligns with the pricing logic in calculatePriceBreakdown utility
*/

-- Add coupon_discount_amount column to invoices table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'coupon_discount_amount'
  ) THEN
    ALTER TABLE invoices ADD COLUMN coupon_discount_amount numeric(10,2) DEFAULT 0 NOT NULL;
  END IF;
END $$;

-- Add check constraint to ensure coupon_discount_amount is non-negative
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'invoices' AND constraint_name = 'invoices_coupon_discount_positive'
  ) THEN
    ALTER TABLE invoices ADD CONSTRAINT invoices_coupon_discount_positive CHECK (coupon_discount_amount >= 0);
  END IF;
END $$;

-- Create index on coupon_discount_amount for performance
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE tablename = 'invoices' AND indexname = 'invoices_coupon_discount_idx'
  ) THEN
    CREATE INDEX invoices_coupon_discount_idx ON invoices(coupon_discount_amount) WHERE coupon_discount_amount > 0;
  END IF;
END $$;

-- Add column comment
COMMENT ON COLUMN invoices.coupon_discount_amount IS 'Discount amount from coupon code, applied after taxes but before custom discounts';