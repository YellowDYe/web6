/*
  # Populate CMS Media Library with All Image References

  1. Extracts all image URLs from the original content
  2. Creates cms_media entries for each unique image
  3. Includes both local files and external URLs (Pexels)
  4. Preserves alt text and context
  
  Images include:
  - Local: logo, hero bg, delivery, benefits, contact, phone icon
  - External: Gallery meal images from Pexels
*/

-- Clear existing media
DELETE FROM cms_media;

-- Insert all local image references
INSERT INTO cms_media (url, alt_text) VALUES
  ('/logo-h-rojo.png', 'Hola Dieta Logo'),
  ('/rectangle-1.png', 'Hero Background Image'),
  ('/clip-path-group.png', 'Delivery Illustration'),
  ('/rectangle.png', 'Benefits Image'),
  ('/clip-path-group-1.png', 'Contact Section Image'),
  ('/phone-call.svg', 'Phone Icon');

-- Insert Pexels gallery images (from original bolt.new Gallery module)
INSERT INTO cms_media (url, alt_text) VALUES
  ('https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=800', 'High protein meal with grilled chicken and vegetables'),
  ('https://images.pexels.com/photos/1640772/pexels-photo-1640772.jpeg?auto=compress&cs=tinysrgb&w=800', 'Low carb meal with steak and asparagus'),
  ('https://images.pexels.com/photos/1640774/pexels-photo-1640774.jpeg?auto=compress&cs=tinysrgb&w=800', 'Keto meal with avocado and cheese'),
  ('https://images.pexels.com/photos/1640775/pexels-photo-1640775.jpeg?auto=compress&cs=tinysrgb&w=800', 'Calorie conscious meal with portion control'),
  ('https://images.pexels.com/photos/1640776/pexels-photo-1640776.jpeg?auto=compress&cs=tinysrgb&w=800', 'High fiber meal with vegetables and grains'),
  ('https://images.pexels.com/photos/1640773/pexels-photo-1640773.jpeg?auto=compress&cs=tinysrgb&w=800', 'Balanced meal for GLP-1 support');

-- Insert StructuredGallery meal images
INSERT INTO cms_media (url, alt_text) VALUES
  ('https://images.pexels.com/photos/1640770/pexels-photo-1640770.jpeg?auto=compress&cs=tinysrgb&w=800', 'Vegetarian Buddha bowl with chickpeas and avocado'),
  ('https://images.pexels.com/photos/1640778/pexels-photo-1640778.jpeg?auto=compress&cs=tinysrgb&w=800', 'Quinoa power bowl with black beans'),
  ('https://images.pexels.com/photos/1640779/pexels-photo-1640779.jpeg?auto=compress&cs=tinysrgb&w=800', 'Grilled white fish with seasonal vegetables');

-- Log results
DO $$
DECLARE
  media_count integer;
BEGIN
  SELECT COUNT(*) INTO media_count FROM cms_media;
  RAISE NOTICE 'Created % media entries in cms_media table', media_count;
END $$;