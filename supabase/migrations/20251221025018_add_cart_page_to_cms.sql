/*
  # Add Cart Page to CMS

  1. New Pages
    - `/cart` - Customer cart page for reviewing orders before checkout

  2. New Modules
    - MainMenu module for cart page (reusable header)
    - CustomerCart module (system module for cart functionality)
    - Footer module for cart page (reusable footer)

  3. Changes
    - Creates cms_page record for cart page
    - Creates cms_modules records for cart page modules
    - Sets proper module_order for cart page

  Note: This migration uses the existing CMS infrastructure and reusable MainMenu/Footer modules
*/

-- Insert cart page
INSERT INTO cms_pages (path, title, module_order)
VALUES (
  '/cart',
  'Carrito de Compras',
  '[]'::jsonb
)
ON CONFLICT (path) DO NOTHING;

-- Get the page ID for the cart page
DO $$
DECLARE
  v_page_id uuid;
  v_main_menu_id uuid;
  v_cart_module_id uuid;
  v_footer_id uuid;
  v_module_order jsonb;
BEGIN
  -- Get the cart page ID
  SELECT id INTO v_page_id
  FROM cms_pages
  WHERE path = '/cart';

  IF v_page_id IS NULL THEN
    RAISE EXCEPTION 'Cart page not found';
  END IF;

  -- Create MainMenu module for cart page
  INSERT INTO cms_modules (page_id, type, content)
  VALUES (
    v_page_id,
    'MainMenu',
    '{
      "logo": "/logo-h-rojo.png",
      "logoAlt": "Hola Dieta Logo",
      "backgroundColor": "bg-[#e9ff93]",
      "navigationItems": []
    }'::jsonb
  )
  RETURNING id INTO v_main_menu_id;

  -- Create CustomerCart system module
  INSERT INTO cms_modules (page_id, type, content)
  VALUES (
    v_page_id,
    'CustomerCart',
    '{}'::jsonb
  )
  RETURNING id INTO v_cart_module_id;

  -- Create Footer module for cart page
  INSERT INTO cms_modules (page_id, type, content)
  VALUES (
    v_page_id,
    'Footer',
    '{
      "backgroundColor": "bg-[#e9ff93]",
      "links": [
        {
          "label": "Política de Privacidad",
          "href": "/politica-de-privacidad"
        },
        {
          "label": "Términos y Condiciones",
          "href": "/terminos-y-condiciones"
        }
      ],
      "contactInfo": {
        "email": "contacto@holadieta.com",
        "phone": "+52 (555) 123-4567",
        "address": "Ciudad de México, México"
      }
    }'::jsonb
  )
  RETURNING id INTO v_footer_id;

  -- Update module_order with the new module IDs
  v_module_order := jsonb_build_array(
    v_main_menu_id::text,
    v_cart_module_id::text,
    v_footer_id::text
  );

  UPDATE cms_pages
  SET module_order = v_module_order
  WHERE id = v_page_id;

  RAISE NOTICE 'Cart page created successfully with % modules', jsonb_array_length(v_module_order);
END $$;
