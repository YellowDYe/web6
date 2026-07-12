/*
  # Add Structured Gallery Sample Data

  1. Sample Data
    - Creates sample structured gallery content
    - 2 rows × 4 columns layout
    - Meal-focused gallery items with descriptions
  
  2. Content Structure
    - Title and subtitle for the gallery section
    - 8 gallery images with descriptions (50-100 characters each)
    - Proper ordering for 2x4 grid layout
*/

-- Insert sample structured gallery data
INSERT INTO modules (page_id, type, content) 
SELECT 
  p.id,
  'StructuredGallery',
  jsonb_build_object(
    'title', 'Our Signature Meal Collection',
    'subtitle', 'Expertly crafted meals designed to fuel your healthy lifestyle',
    'backgroundColor', 'bg-[#f4ffeb]',
    'images', jsonb_build_array(
      jsonb_build_object(
        'id', 'meal-1',
        'imageUrl', 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=800',
        'imageAlt', 'High protein grilled chicken meal',
        'description', 'Grilled chicken breast with quinoa and roasted vegetables - perfect for muscle building.',
        'order', 0
      ),
      jsonb_build_object(
        'id', 'meal-2',
        'imageUrl', 'https://images.pexels.com/photos/1640772/pexels-photo-1640772.jpeg?auto=compress&cs=tinysrgb&w=800',
        'imageAlt', 'Fresh salmon with asparagus',
        'description', 'Pan-seared salmon with steamed asparagus and sweet potato - rich in omega-3 fatty acids.',
        'order', 1
      ),
      jsonb_build_object(
        'id', 'meal-3',
        'imageUrl', 'https://images.pexels.com/photos/1640770/pexels-photo-1640770.jpeg?auto=compress&cs=tinysrgb&w=800',
        'imageAlt', 'Vegetarian Buddha bowl',
        'description', 'Colorful Buddha bowl with chickpeas, avocado, and tahini dressing - plant-based nutrition.',
        'order', 2
      ),
      jsonb_build_object(
        'id', 'meal-4',
        'imageUrl', 'https://images.pexels.com/photos/1640774/pexels-photo-1640774.jpeg?auto=compress&cs=tinysrgb&w=800',
        'imageAlt', 'Lean beef stir-fry',
        'description', 'Lean beef stir-fry with mixed vegetables and brown rice - balanced macronutrients.',
        'order', 3
      ),
      jsonb_build_object(
        'id', 'meal-5',
        'imageUrl', 'https://images.pexels.com/photos/1640775/pexels-photo-1640775.jpeg?auto=compress&cs=tinysrgb&w=800',
        'imageAlt', 'Mediterranean chicken salad',
        'description', 'Mediterranean chicken salad with olives, feta, and olive oil dressing - heart-healthy.',
        'order', 4
      ),
      jsonb_build_object(
        'id', 'meal-6',
        'imageUrl', 'https://images.pexels.com/photos/1640776/pexels-photo-1640776.jpeg?auto=compress&cs=tinysrgb&w=800',
        'imageAlt', 'Turkey and vegetable wrap',
        'description', 'Whole wheat turkey wrap with fresh vegetables and hummus - portable and nutritious.',
        'order', 5
      ),
      jsonb_build_object(
        'id', 'meal-7',
        'imageUrl', 'https://images.pexels.com/photos/1640778/pexels-photo-1640778.jpeg?auto=compress&cs=tinysrgb&w=800',
        'imageAlt', 'Quinoa power bowl',
        'description', 'Quinoa power bowl with black beans, corn, and cilantro lime dressing - superfood blend.',
        'order', 6
      ),
      jsonb_build_object(
        'id', 'meal-8',
        'imageUrl', 'https://images.pexels.com/photos/1640779/pexels-photo-1640779.jpeg?auto=compress&cs=tinysrgb&w=800',
        'imageAlt', 'Grilled fish with vegetables',
        'description', 'Grilled white fish with seasonal vegetables and lemon herb seasoning - light and fresh.',
        'order', 7
      )
    )
  )
FROM pages p 
WHERE p.path = '/' 
AND NOT EXISTS (
  SELECT 1 FROM modules m 
  WHERE m.page_id = p.id 
  AND m.type = 'StructuredGallery'
);

-- Update the home page module order to include the new structured gallery
UPDATE pages 
SET module_order = COALESCE(module_order, '[]'::jsonb) || 
  (SELECT jsonb_build_array(m.id) 
   FROM modules m 
   WHERE m.page_id = pages.id 
   AND m.type = 'StructuredGallery' 
   LIMIT 1)
WHERE path = '/' 
AND EXISTS (
  SELECT 1 FROM modules m 
  WHERE m.page_id = pages.id 
  AND m.type = 'StructuredGallery'
);