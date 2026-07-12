/*
  # Add Customer Account Page to CMS

  1. Overview
    - Creates a new CMS page for the customer account page at path "/account"
    - Adds MainMenu, CustomerProfile, and Footer modules to the page
    - Makes MainMenu and Footer modules editable through CMS
    - CustomerProfile module is a system module (non-editable content, but moveable)

  2. New Page
    - Path: `/account`
    - Title: "Mi Cuenta"
    - Module order: [MainMenu, CustomerProfile, Footer]

  3. Modules Created
    - **MainMenu**: Reuses the existing MainMenu module from homepage for consistency
    - **CustomerProfile**: New system module that renders customer account information
    - **Footer**: Reuses the existing Footer module from homepage for consistency

  4. Security
    - All CMS tables already have RLS enabled
    - Public can view published pages and modules
    - Authenticated users can manage CMS content

  5. Notes
    - The CustomerProfile module is marked as a system module with is_custom = false
    - The module content is minimal since the actual rendering is handled by the React component
    - This allows the account page structure to be customizable while keeping the profile logic secure
*/

DO $$
DECLARE
  account_page_id uuid;
  main_menu_module_id uuid;
  customer_profile_module_id uuid;
  footer_module_id uuid;
  homepage_main_menu_id uuid;
  homepage_footer_id uuid;
BEGIN
  -- Check if account page already exists
  IF EXISTS (SELECT 1 FROM cms_pages WHERE path = '/account') THEN
    RAISE NOTICE 'Account page already exists, skipping migration';
    RETURN;
  END IF;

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

  -- Create the account page
  INSERT INTO cms_pages (path, title, module_order)
  VALUES ('/account', 'Mi Cuenta', '[]'::jsonb)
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
          jsonb_build_object('label', 'Mi Cuenta', 'href', '/account', 'active', true)
        )
      )
    )
    RETURNING id INTO main_menu_module_id;
  END IF;

  RAISE NOTICE 'Created MainMenu module with ID: %', main_menu_module_id;

  -- Create CustomerProfile module (system module, non-editable content)
  INSERT INTO cms_modules (page_id, type, content)
  VALUES (
    account_page_id,
    'CustomerProfile',
    jsonb_build_object(
      'title', 'Perfil del Cliente',
      'description', 'Módulo del sistema para mostrar información de cuenta del cliente',
      'isSystemModule', true
    )
  )
  RETURNING id INTO customer_profile_module_id;

  RAISE NOTICE 'Created CustomerProfile module with ID: %', customer_profile_module_id;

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
    customer_profile_module_id::text,
    footer_module_id::text
  )
  WHERE id = account_page_id;

  RAISE NOTICE 'Updated module order for account page';
  RAISE NOTICE 'Customer account page setup complete!';

END $$;
