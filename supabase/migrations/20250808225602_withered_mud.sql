/*
  # Create view for customer restrictions

  1. New Views
    - `customer_restriction_ingredients` - View to get ingredients with restrictions or spicy properties
  
  2. Purpose
    - Provides a filtered view of ingredients that can be used for customer dietary restrictions
    - Only shows ingredients where ingredient_restriction = true OR ingredient_spicy = true
    - Includes ingredient details needed for the dropdown selection
*/

-- Create view for ingredients that can be used as customer restrictions
CREATE OR REPLACE VIEW customer_restriction_ingredients AS
SELECT 
  i.id,
  i.ingredient_id,
  i.ingredient_name,
  i.ingredient_restriction,
  i.ingredient_spicy,
  ic.ingredient_category as category_name
FROM ingredients i
LEFT JOIN ingredient_categories ic ON i.ingredient_category_id = ic.ingredient_category_id
WHERE i.ingredient_restriction = true OR i.ingredient_spicy = true
ORDER BY i.ingredient_name;

-- Grant access to authenticated users
GRANT SELECT ON customer_restriction_ingredients TO authenticated;