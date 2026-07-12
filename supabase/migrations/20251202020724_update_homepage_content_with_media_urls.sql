/*
  # Update Homepage Content with Media URLs

  Updates all module content to use the actual image URLs from cms_media table
  instead of hardcoded file paths that don't exist.
*/

DO $$
DECLARE
  homepage_id uuid;
  logo_url text;
  hero_bg_url text;
  delivery_url text;
  benefits_url text;
  contact_url text;
  plan1_url text;
  plan2_url text;
  plan3_url text;
BEGIN
  -- Get homepage ID
  SELECT id INTO homepage_id FROM cms_pages WHERE path = '/';
  
  -- Get media URLs
  SELECT url INTO logo_url FROM cms_media WHERE alt_text = 'Hola Dieta Logo';
  SELECT url INTO hero_bg_url FROM cms_media WHERE alt_text = 'Hero Background';
  SELECT url INTO delivery_url FROM cms_media WHERE alt_text = 'Delivery Illustration';
  SELECT url INTO benefits_url FROM cms_media WHERE alt_text = 'Benefits Image';
  SELECT url INTO contact_url FROM cms_media WHERE alt_text = 'Contact Image';
  SELECT url INTO plan1_url FROM cms_media WHERE alt_text = 'Balance Plan Card';
  SELECT url INTO plan2_url FROM cms_media WHERE alt_text = 'Fitness Plan Card';
  SELECT url INTO plan3_url FROM cms_media WHERE alt_text = 'Low Carb Plan Card';
  
  -- Update MainMenu module
  UPDATE cms_modules
  SET content = jsonb_set(content, '{logo}', to_jsonb(logo_url))
  WHERE page_id = homepage_id AND type = 'MainMenu';
  
  -- Update MainHero module - remove background image for now, use solid color
  UPDATE cms_modules
  SET content = content || '{"rightBackgroundColor": "bg-pink-100"}'::jsonb
  WHERE page_id = homepage_id AND type = 'MainHero';
  
  -- Update MultiCardFeature module - update all card images
  UPDATE cms_modules
  SET content = jsonb_set(
    jsonb_set(
      jsonb_set(
        content,
        '{cards,0,imageUrl}',
        to_jsonb(plan1_url)
      ),
      '{cards,1,imageUrl}',
      to_jsonb(plan2_url)
    ),
    '{cards,2,imageUrl}',
    to_jsonb(plan3_url)
  )
  WHERE page_id = homepage_id AND type = 'MultiCardFeature';
  
  -- Update FeatureFullImage module
  UPDATE cms_modules
  SET content = jsonb_set(content, '{leftImage}', to_jsonb(delivery_url))
  WHERE page_id = homepage_id AND type = 'FeatureFullImage';
  
  -- Update FeatureSquareImage module
  UPDATE cms_modules
  SET content = jsonb_set(content, '{leftImage}', to_jsonb(benefits_url))
  WHERE page_id = homepage_id AND type = 'FeatureSquareImage';
  
  -- Update FeaturePillImage module
  UPDATE cms_modules
  SET content = jsonb_set(content, '{leftImage}', to_jsonb(contact_url))
  WHERE page_id = homepage_id AND type = 'FeaturePillImage';
  
  -- Update Footer module
  UPDATE cms_modules
  SET content = jsonb_set(content, '{logo}', to_jsonb(logo_url))
  WHERE page_id = homepage_id AND type = 'Footer';
  
  RAISE NOTICE 'Updated all modules with media URLs';
END $$;