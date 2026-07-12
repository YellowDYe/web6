/*
  # Add Checkout Page to CMS

  1. Overview
    - Creates a proper CMS page for the checkout/account page at path "/account"
    - Adds MainMenu, CustomerCart (checkout content), and Footer modules to the page
    - Makes MainMenu and Footer modules editable through CMS
    - CustomerCart module is a system module (non-editable content, but moveable)

  2. Page Structure
    - Path: `/account`
    - Title: "Revisar Pedido"
    - Module order: [MainMenu, CustomerCart, Footer]

  3. Modules
    - **MainMenu**: Reuses the existing MainMenu module from homepage for consistency
    - **CustomerCart**: New system module that renders the checkout interface
    - **Footer**: Reuses the existing Footer module from homepage for consistency

  4. Security
    - All CMS tables already have RLS enabled
    - Public can view published pages and modules
    - Authenticated users can manage CMS content

  5. Notes
    - The CustomerCart module is marked as a system module with isSystemModule = true
    - The module content is minimal since the actual rendering is handled by the React component
    - This allows the checkout page structure to be customizable while keeping the checkout logic secure
*/

DO $$
DECLARE
  account_page_id uuid;
  main_menu_module_id uuid;
  customer_cart_module_id uuid;
  footer_module_id uuid;
  homepage_main_menu_id uuid;
  homepage_footer_id uuid;
BEGIN
  -- Delete the existing account page if it exists
  DELETE FROM cms_pages WHERE path = '/account';

  RAISE NOTICE 'Deleted old account page configuration if any';

  -- Get the MainMenu and Footer module IDs from the homepage to reuse the same content
  SELECT id INTO homepage_main_menu_id
  FROM cms_modules
  WHERE type = 'MainMenu'
  AND page_id = (SELECT id FROM cms_pages WHERE path = '/')
  LIMIT 1;

  SELECT id INTO homepage_footer_id
  FROM cms_modules
  WHERE type = 'Footer'
  AND page_id = (SELECT id FROM cms_pages WHERE path = '/')
  LIMIT 1;

  -- Create the account/checkout page
  INSERT INTO cms_pages (path, title, module_order)
  VALUES ('/account', 'Revisar Pedido', '[]'::jsonb)
  RETURNING id INTO account_page_id;

  RAISE NOTICE 'Created account page with ID: %', account_page_id;

  -- Create MainMenu module for account page (copy from homepage if available)
  IF homepage_main_menu_id IS NOT NULL THEN
    -- Copy the MainMenu module from homepage
    INSERT INTO cms_modules (page_id, type, content)
    SELECT account_page_id, type, content
    FROM cms_modules
    WHERE id = homepage_main_menu_id
    RETURNING id INTO main_menu_module_id;
  ELSE
    -- Create a new MainMenu module with default content
    INSERT INTO cms_modules (page_id, type, content)
    VALUES (
      account_page_id,
      'MainMenu',
      jsonb_build_object(
        'logoUrl', '/logo-h-rojo.png',
        'navigationItems', jsonb_build_array(
          jsonb_build_object('label', 'Inicio', 'href', '/', 'active', false),
          jsonb_build_object('label', 'Ordenar', 'href', '/order', 'active', false),
          jsonb_build_object('label', 'Mi Cuenta', 'href', '/account', 'active', true)
        )
      )
    )
    RETURNING id INTO main_menu_module_id;
  END IF;

  RAISE NOTICE 'Created MainMenu module with ID: %', main_menu_module_id;

  -- Create CustomerCart module (system module, non-editable content)
  INSERT INTO cms_modules (page_id, type, content)
  VALUES (
    account_page_id,
    'CustomerCart',
    jsonb_build_object(
      'title', 'Revisar Pedido',
      'description', 'Módulo del sistema para revisar y confirmar pedidos',
      'isSystemModule', true
    )
  )
  RETURNING id INTO customer_cart_module_id;

  RAISE NOTICE 'Created CustomerCart module with ID: %', customer_cart_module_id;

  -- Create Footer module for account page (copy from homepage if available)
  IF homepage_footer_id IS NOT NULL THEN
    -- Copy the Footer module from homepage
    INSERT INTO cms_modules (page_id, type, content)
    SELECT account_page_id, type, content
    FROM cms_modules
    WHERE id = homepage_footer_id
    RETURNING id INTO footer_module_id;
  ELSE
    -- Create a new Footer module with default content
    INSERT INTO cms_modules (page_id, type, content)
    VALUES (
      account_page_id,
      'Footer',
      jsonb_build_object(
        'companyName', 'Hola Dieta',
        'year', 2024,
        'links', jsonb_build_array(
          jsonb_build_object('label', 'Inicio', 'href', '/'),
          jsonb_build_object('label', 'Ordenar', 'href', '/order'),
          jsonb_build_object('label', 'Mi Cuenta', 'href', '/account')
        )
      )
    )
    RETURNING id INTO footer_module_id;
  END IF;

  RAISE NOTICE 'Created Footer module with ID: %', footer_module_id;

  -- Update the page's module_order with all three modules
  UPDATE cms_pages
  SET module_order = jsonb_build_array(
    main_menu_module_id::text,
    customer_cart_module_id::text,
    footer_module_id::text
  )
  WHERE id = account_page_id;

  RAISE NOTICE 'Updated module order for account page';
  RAISE NOTICE 'Account page CMS setup complete!';

END $$;
