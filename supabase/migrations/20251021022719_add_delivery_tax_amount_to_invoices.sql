/*
  # Add delivery tax amount to invoices

  1. Schema Changes
    - Add `delivery_tax_amount` column to `invoices` table
    - Column stores the tax amount specifically for delivery (IVA applied to delivery)
    - Default value of 0 for existing records
    - Non-nullable with default value for backward compatibility

  2. Purpose
    - Separate tracking of delivery tax from item tax
    - Enables accurate tax reporting and breakdown
    - Improves invoice transparency by showing delivery tax separately
    - Ensures PayPal invoices display correct tax breakdown

  3. Calculation
    - delivery_tax_amount = delivery_option_price * (tax_rate / 100)
    - This is calculated and stored when creating/updating invoices
    - The total_amount includes: subtotal + delivery_option_price + tax_amount + delivery_tax_amount - custom_discount_amount

  4. Migration Notes
    - Existing invoices will have delivery_tax_amount set to 0
    - New invoices will calculate and store the actual delivery tax
    - System maintains backward compatibility
*/

-- Add delivery_tax_amount column to invoices table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'invoices' AND column_name = 'delivery_tax_amount'
  ) THEN
    ALTER TABLE invoices ADD COLUMN delivery_tax_amount numeric(10,2) DEFAULT 0 NOT NULL;
    
    -- Add comment for documentation
    COMMENT ON COLUMN invoices.delivery_tax_amount IS 'Tax amount specifically for delivery service (IVA applied to delivery_option_price)';
    
    -- Create index for potential queries filtering/sorting by delivery tax
    CREATE INDEX IF NOT EXISTS invoices_delivery_tax_amount_idx ON invoices(delivery_tax_amount);
  END IF;
END $$;