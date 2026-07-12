/*
  # Add Gallery Sample Data

  1. Sample Data
    - Creates sample gallery items for demonstration
    - Includes various meal types and dietary preferences
    - Uses placeholder images that match the design

  2. Module Integration
    - Shows how gallery data can be structured
    - Demonstrates different layout options
    - Provides realistic content for testing
*/

-- Insert sample gallery data into a page (assuming you have a home page)
DO $$
DECLARE
  home_page_id uuid;
  gallery_module_id uuid;
BEGIN
  -- Get or create home page
  SELECT id INTO home_page_id FROM pages WHERE path = '/' LIMIT 1;
  
  IF home_page_id IS NULL THEN
    INSERT INTO pages (path, title, module_order) 
    VALUES ('/', 'Home Page', '{}') 
    RETURNING id INTO home_page_id;
  END IF;

  -- Create gallery module
  INSERT INTO modules (page_id, type, content) 
  VALUES (
    home_page_id,
    'Gallery',
    '{
      "title": "Meals Designed to Support Your Health Goals",
      "subtitle": "It''s easy to fuel up and feel good with ready-to-eat meals across 8 dietary preferences- all developed by our registered dietitians.",
      "layout": "grid",
      "itemsPerPage": 6,
      "showPagination": true,
      "backgroundColor": "bg-white",
      "columns": {
        "mobile": 1,
        "tablet": 2,
        "desktop": 3
      },
      "items": [
        {
          "id": "high-protein",
          "title": "High Protein",
          "description": "Deliciously satisfying meals with 30+ grams of protein.",
          "imageUrl": "https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=800",
          "imageAlt": "High protein meal with grilled chicken and vegetables",
          "category": "Protein"
        },
        {
          "id": "carb-conscious",
          "title": "Carb Conscious",
          "description": "Balanced meals with around 35 grams of total carbs or less.",
          "imageUrl": "https://images.pexels.com/photos/1640772/pexels-photo-1640772.jpeg?auto=compress&cs=tinysrgb&w=800",
          "imageAlt": "Low carb meal with steak and asparagus",
          "category": "Low Carb"
        },
        {
          "id": "keto",
          "title": "Keto",
          "description": "Keto-friendly meals with around 15 grams of net carbs or less.",
          "imageUrl": "https://images.pexels.com/photos/1640774/pexels-photo-1640774.jpeg?auto=compress&cs=tinysrgb&w=800",
          "imageAlt": "Keto meal with avocado and cheese",
          "category": "Keto"
        },
        {
          "id": "calorie-smart",
          "title": "Calorie Smart",
          "description": "Nutritious and perfectly portioned meals with 550 calories or less per serving.",
          "imageUrl": "https://images.pexels.com/photos/1640775/pexels-photo-1640775.jpeg?auto=compress&cs=tinysrgb&w=800",
          "imageAlt": "Calorie conscious meal with portion control",
          "category": "Calorie Smart"
        },
        {
          "id": "fiber-filled",
          "title": "Fiber-Filled",
          "description": "Satisfying meals with 6+ grams of fiber to help support your gut.",
          "imageUrl": "https://images.pexels.com/photos/1640776/pexels-photo-1640776.jpeg?auto=compress&cs=tinysrgb&w=800",
          "imageAlt": "High fiber meal with vegetables and grains",
          "category": "Fiber"
        },
        {
          "id": "glp1-balance",
          "title": "GLP-1 Balance",
          "description": "Perfectly portioned, protein-forward, and calorie-friendly meals.",
          "imageUrl": "https://images.pexels.com/photos/1640773/pexels-photo-1640773.jpeg?auto=compress&cs=tinysrgb&w=800",
          "imageAlt": "Balanced meal for GLP-1 support",
          "category": "Balance"
        }
      ]
    }'::jsonb
  ) RETURNING id INTO gallery_module_id;

  -- Update page module order to include the gallery
  UPDATE pages 
  SET module_order = array_append(
    COALESCE(module_order, '{}'), 
    gallery_module_id::text
  )
  WHERE id = home_page_id;

END $$;