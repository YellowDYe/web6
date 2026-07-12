/*
  # Fix System Module Consistency

  1. Overview
    - Ensures all customer-facing pages have consistent module structure
    - Adds missing MainMenu modules
    - Marks system modules with isSystemModule flag
    - Removes unnecessary modules
    
  2. Changes
    - Add MainMenu to /order page
    - Update CustomerCart to have isSystemModule flag
    - Remove extra modules from /order page
    - Ensure module_order is correct for all pages
    
  3. Standard Structure for System Module Pages
    - MainMenu (header)
    - [System Module] (CustomerOrder, CustomerCart, CustomerCheckout, CustomerProfile)
    - Footer
*/

DO $$
DECLARE
  order_page_id uuid;
  cart_page_id uuid;
  order_main_menu_id uuid;
  order_module_id uuid;
  order_footer_id uuid;
  cart_module_id uuid;
  homepage_main_menu_id uuid;
BEGIN
  -- Get page IDs
  SELECT id INTO order_page_id FROM cms_pages WHERE path = '/order';
  SELECT id INTO cart_page_id FROM cms_pages WHERE path = '/cart';

  -- Get homepage MainMenu to copy
  SELECT id INTO homepage_main_menu_id
  FROM cms_modules
  WHERE type = 'MainMenu'
  AND page_id = (SELECT id FROM cms_pages WHERE path = '/')
  LIMIT 1;

  -- Fix /order page
  IF order_page_id IS NOT NULL THEN
    -- Remove extra modules from order page (keep only CustomerOrder and Footer)
    DELETE FROM cms_modules
    WHERE page_id = order_page_id
    AND type NOT IN ('CustomerOrder', 'Footer', 'MainMenu');

    RAISE NOTICE 'Cleaned up extra modules from /order page';

    -- Check if MainMenu exists for order page
    SELECT id INTO order_main_menu_id
    FROM cms_modules
    WHERE page_id = order_page_id AND type = 'MainMenu';

    -- Add MainMenu if it doesn't exist
    IF order_main_menu_id IS NULL THEN
      IF homepage_main_menu_id IS NOT NULL THEN
        -- Copy from homepage
        INSERT INTO cms_modules (page_id, type, content)
        SELECT order_page_id, type, content
        FROM cms_modules
        WHERE id = homepage_main_menu_id
        RETURNING id INTO order_main_menu_id;
      ELSE
        -- Create new one
        INSERT INTO cms_modules (page_id, type, content)
        VALUES (
          order_page_id,
          'MainMenu',
          jsonb_build_object(
            'logoUrl', '/logo-h-rojo.png',
            'navigationItems', jsonb_build_array()
          )
        )
        RETURNING id INTO order_main_menu_id;
      END IF;

      RAISE NOTICE 'Added MainMenu to /order page with ID: %', order_main_menu_id;
    END IF;

    -- Get CustomerOrder and Footer IDs
    SELECT id INTO order_module_id
    FROM cms_modules
    WHERE page_id = order_page_id AND type = 'CustomerOrder';

    SELECT id INTO order_footer_id
    FROM cms_modules
    WHERE page_id = order_page_id AND type = 'Footer';

    -- Update module_order for order page
    IF order_main_menu_id IS NOT NULL AND order_module_id IS NOT NULL AND order_footer_id IS NOT NULL THEN
      UPDATE cms_pages
      SET module_order = jsonb_build_array(
        order_main_menu_id::text,
        order_module_id::text,
        order_footer_id::text
      )
      WHERE id = order_page_id;

      RAISE NOTICE 'Updated module_order for /order page';
    END IF;

    -- Ensure CustomerOrder has isSystemModule flag
    UPDATE cms_modules
    SET content = jsonb_set(
      COALESCE(content, '{}'::jsonb),
      '{isSystemModule}',
      'true'::jsonb
    )
    WHERE page_id = order_page_id
    AND type = 'CustomerOrder'
    AND (content->>'isSystemModule' IS NULL OR content->>'isSystemModule' != 'true');

    RAISE NOTICE 'Updated CustomerOrder isSystemModule flag';
  END IF;

  -- Fix /cart page - add isSystemModule flag to CustomerCart
  IF cart_page_id IS NOT NULL THEN
    SELECT id INTO cart_module_id
    FROM cms_modules
    WHERE page_id = cart_page_id AND type = 'CustomerCart';

    IF cart_module_id IS NOT NULL THEN
      UPDATE cms_modules
      SET content = jsonb_set(
        COALESCE(content, '{}'::jsonb),
        '{isSystemModule}',
        'true'::jsonb
      )
      WHERE id = cart_module_id
      AND (content->>'isSystemModule' IS NULL OR content->>'isSystemModule' != 'true');

      RAISE NOTICE 'Updated CustomerCart isSystemModule flag';
    END IF;
  END IF;

  RAISE NOTICE 'System module consistency check complete!';

END $$;
