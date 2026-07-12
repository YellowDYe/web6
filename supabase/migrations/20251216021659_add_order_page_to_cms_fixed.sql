/*
  # Add Order Page to CMS
  
  1. New Page
    - Creates `/order` page in cms_pages
    - Uses CustomerProfile module which includes the order interface
    
  2. Navigation Update
    - Adds "Ordenar" link to main menu navigation
    - Positioned between "Planes" and other items
*/

-- Create the order page
INSERT INTO cms_pages (id, path, title, module_order)
VALUES (
  gen_random_uuid(),
  '/order',
  'Hacer Pedido',
  '["a4bee904-9ad1-472d-b8fe-843ed56ada39"]'::jsonb
)
ON CONFLICT (path) DO UPDATE SET
  title = EXCLUDED.title,
  module_order = EXCLUDED.module_order,
  updated_at = now();

-- Update the main menu to include the order page link
UPDATE cms_modules
SET content = jsonb_set(
  content,
  '{navigationItems}',
  jsonb_build_array(
    jsonb_build_object('href', '/', 'label', 'Planes', 'active', false),
    jsonb_build_object('href', '/order', 'label', 'Ordenar', 'active', false),
    jsonb_build_object('href', '/about', 'label', 'Nosotros', 'active', true),
    jsonb_build_object('href', '/faq', 'label', 'FAQ', 'active', false),
    jsonb_build_object('href', '/contact', 'label', 'Contact', 'active', false)
  )
)
WHERE type = 'MainMenu';
