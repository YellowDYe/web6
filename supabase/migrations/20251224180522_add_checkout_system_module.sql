/*
  # Add Checkout System Module to CMS

  1. Overview
    - Adds the CustomerCheckout system module to the checkout page
    - Ensures consistency with other system modules (CustomerCart, CustomerProfile, CustomerOrder)
    
  2. Changes
    - Inserts CustomerCheckout module into cms_modules for the checkout page
    - Updates the module_order to include the checkout module between header and footer
    
  3. System Module Pattern
    - All system modules follow the same pattern:
      - MainMenu (header)
      - [System Module] (CustomerCheckout, CustomerCart, CustomerProfile, CustomerOrder)
      - Footer
    
  4. Security
    - RLS already enabled on cms_modules
    - Public can view, authenticated users can manage
*/

DO $$
DECLARE
  checkout_page_id uuid;
  main_menu_id uuid;
  footer_id uuid;
  checkout_module_id uuid;
BEGIN
  -- Get the checkout page ID
  SELECT id INTO checkout_page_id
  FROM cms_pages
  WHERE path = '/checkout';

  IF checkout_page_id IS NULL THEN
    RAISE EXCEPTION 'Checkout page not found';
  END IF;

  -- Get existing MainMenu and Footer module IDs
  SELECT id INTO main_menu_id
  FROM cms_modules
  WHERE page_id = checkout_page_id AND type = 'MainMenu'
  LIMIT 1;

  SELECT id INTO footer_id
  FROM cms_modules
  WHERE page_id = checkout_page_id AND type = 'Footer'
  LIMIT 1;

  -- Delete any existing CustomerCheckout module to avoid duplicates
  DELETE FROM cms_modules
  WHERE page_id = checkout_page_id AND type = 'CustomerCheckout';

  -- Create the CustomerCheckout system module
  INSERT INTO cms_modules (page_id, type, content)
  VALUES (
    checkout_page_id,
    'CustomerCheckout',
    jsonb_build_object(
      'title', 'Revisar y Confirmar Pedido',
      'description', 'Revisa los detalles de tu pedido antes de proceder al pago',
      'isSystemModule', true
    )
  )
  RETURNING id INTO checkout_module_id;

  RAISE NOTICE 'Created CustomerCheckout module with ID: %', checkout_module_id;

  -- Update the checkout page's module_order to include all three modules
  UPDATE cms_pages
  SET module_order = jsonb_build_array(
    main_menu_id::text,
    checkout_module_id::text,
    footer_id::text
  )
  WHERE id = checkout_page_id;

  RAISE NOTICE 'Updated checkout page module order';

  -- Verify and fix other system module pages for consistency

  -- Fix cart page if needed
  DECLARE
    cart_page_id uuid;
    cart_main_menu_id uuid;
    cart_module_id uuid;
    cart_footer_id uuid;
  BEGIN
    SELECT id INTO cart_page_id FROM cms_pages WHERE path = '/cart';
    
    IF cart_page_id IS NOT NULL THEN
      SELECT id INTO cart_main_menu_id FROM cms_modules WHERE page_id = cart_page_id AND type = 'MainMenu' LIMIT 1;
      SELECT id INTO cart_module_id FROM cms_modules WHERE page_id = cart_page_id AND type = 'CustomerCart' LIMIT 1;
      SELECT id INTO cart_footer_id FROM cms_modules WHERE page_id = cart_page_id AND type = 'Footer' LIMIT 1;
      
      IF cart_module_id IS NOT NULL THEN
        UPDATE cms_pages
        SET module_order = jsonb_build_array(
          cart_main_menu_id::text,
          cart_module_id::text,
          cart_footer_id::text
        )
        WHERE id = cart_page_id;
        
        RAISE NOTICE 'Fixed cart page module order';
      END IF;
    END IF;
  END;

  -- Fix account page if needed
  DECLARE
    account_page_id uuid;
    account_main_menu_id uuid;
    account_profile_id uuid;
    account_footer_id uuid;
  BEGIN
    SELECT id INTO account_page_id FROM cms_pages WHERE path = '/account';
    
    IF account_page_id IS NOT NULL THEN
      SELECT id INTO account_main_menu_id FROM cms_modules WHERE page_id = account_page_id AND type = 'MainMenu' LIMIT 1;
      SELECT id INTO account_profile_id FROM cms_modules WHERE page_id = account_page_id AND type = 'CustomerProfile' LIMIT 1;
      SELECT id INTO account_footer_id FROM cms_modules WHERE page_id = account_page_id AND type = 'Footer' LIMIT 1;
      
      IF account_profile_id IS NOT NULL THEN
        UPDATE cms_pages
        SET module_order = jsonb_build_array(
          account_main_menu_id::text,
          account_profile_id::text,
          account_footer_id::text
        )
        WHERE id = account_page_id;
        
        RAISE NOTICE 'Fixed account page module order';
      END IF;
    END IF;
  END;

  -- Fix order page if needed
  DECLARE
    order_page_id uuid;
    order_main_menu_id uuid;
    order_module_id uuid;
    order_footer_id uuid;
  BEGIN
    SELECT id INTO order_page_id FROM cms_pages WHERE path = '/order';
    
    IF order_page_id IS NOT NULL THEN
      SELECT id INTO order_main_menu_id FROM cms_modules WHERE page_id = order_page_id AND type = 'MainMenu' LIMIT 1;
      SELECT id INTO order_module_id FROM cms_modules WHERE page_id = order_page_id AND type = 'CustomerOrder' LIMIT 1;
      SELECT id INTO order_footer_id FROM cms_modules WHERE page_id = order_page_id AND type = 'Footer' LIMIT 1;
      
      -- Create CustomerOrder module if it doesn't exist
      IF order_module_id IS NULL THEN
        INSERT INTO cms_modules (page_id, type, content)
        VALUES (
          order_page_id,
          'CustomerOrder',
          jsonb_build_object(
            'title', 'Hacer Pedido',
            'description', 'Selecciona tu plan y personaliza tus comidas',
            'isSystemModule', true
          )
        )
        RETURNING id INTO order_module_id;
        
        RAISE NOTICE 'Created CustomerOrder module with ID: %', order_module_id;
      END IF;
      
      IF order_module_id IS NOT NULL THEN
        UPDATE cms_pages
        SET module_order = jsonb_build_array(
          order_main_menu_id::text,
          order_module_id::text,
          order_footer_id::text
        )
        WHERE id = order_page_id;
        
        RAISE NOTICE 'Fixed order page module order';
      END IF;
    END IF;
  END;

  RAISE NOTICE 'System modules setup complete and verified!';

END $$;
