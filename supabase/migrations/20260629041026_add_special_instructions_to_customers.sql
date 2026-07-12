-- Add special_instructions column to customers table
ALTER TABLE customers ADD COLUMN IF NOT EXISTS special_instructions text;

-- Add family member special instructions columns
ALTER TABLE customers ADD COLUMN IF NOT EXISTS family_member_1_special_instructions text;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS family_member_2_special_instructions text;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS family_member_3_special_instructions text;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS family_member_4_special_instructions text;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS family_member_5_special_instructions text;
