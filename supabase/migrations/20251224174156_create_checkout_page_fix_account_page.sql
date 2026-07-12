/*
  # Create Checkout Page and Fix Account Page

  1. Overview
    - Creates a proper CMS page for checkout at path "/checkout"
    - Updates the existing account page to show profile/order history content
    - Adds MainMenu, CustomerCart (checkout), and Footer modules to checkout page
    - Updates account page to show CustomerProfile module instead of checkout

  2. Checkout Page Structure
    - Path: `/checkout`
    - Title: "Revisar Pedido"
    - Module order: [MainMenu, Footer] (CustomerCart is not a CMS module, it's embedded in the page component)

  3. Account Page Structure
    - Path: `/account`
    - Title: "Mi Cuenta"
    - Module order: [MainMenu, CustomerProfile, Footer]

  4. Security
    - All CMS tables already have RLS enabled
    - Public can view published pages and modules
    - Authenticated users can manage CMS content

  5. Notes
    - The checkout page is rendered by CustomerCheckoutPage component
    - The account page is rendered by CustomerAccountPage component
    - Both use CMS for header/footer consistency
*/

DO $$
DECLARE
  checkout_page_id uuid;
  account_page_id uuid;
  main_menu_module_id uuid;
  footer_module_id uuid;
  profile_module_id uuid;
  homepage_main_menu_id uuid;
  homepage_footer_id uuid;
BEGIN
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

  -- Delete the existing checkout page if it exists
  DELETE FROM cms_pages WHERE path = '/checkout';

  RAISE NOTICE 'Deleted old checkout page configuration if any';

  -- Update the existing account page title
  UPDATE cms_pages
  SET title = 'Mi Cuenta'
  WHERE path = '/account';

  RAISE NOTICE 'Updated account page title';

  -- Create the checkout page
  INSERT INTO cms_pages (path, title, module_order)
  VALUES ('/checkout', 'Revisar Pedido', '[]'::jsonb)
  RETURNING id INTO checkout_page_id;

  RAISE NOTICE 'Created checkout page with ID: %', checkout_page_id;

  -- Create MainMenu module for checkout page (copy from homepage if available)
  IF homepage_main_menu_id IS NOT NULL THEN
    INSERT INTO cms_modules (page_id, type, content)
    SELECT checkout_page_id, type, content
    FROM cms_modules
    WHERE id = homepage_main_menu_id
    RETURNING id INTO main_menu_module_id;
  ELSE
    INSERT INTO cms_modules (page_id, type, content)
    VALUES (
      checkout_page_id,
      'MainMenu',
      jsonb_build_object(
        'logoUrl', '/logo-h-rojo.png',
        'navigationItems', jsonb_build_array(
          jsonb_build_object('label', 'Inicio', 'href', '/', 'active', false),
          jsonb_build_object('label', 'Ordenar', 'href', '/order', 'active', false),
          jsonb_build_object('label', 'Carrito', 'href', '/cart', 'active', false),
          jsonb_build_object('label', 'Mi Cuenta', 'href', '/account', 'active', false)
        )
      )
    )
    RETURNING id INTO main_menu_module_id;
  END IF;

  RAISE NOTICE 'Created MainMenu module for checkout with ID: %', main_menu_module_id;

  -- Create Footer module for checkout page (copy from homepage if available)
  IF homepage_footer_id IS NOT NULL THEN
    INSERT INTO cms_modules (page_id, type, content)
    SELECT checkout_page_id, type, content
    FROM cms_modules
    WHERE id = homepage_footer_id
    RETURNING id INTO footer_module_id;
  ELSE
    INSERT INTO cms_modules (page_id, type, content)
    VALUES (
      checkout_page_id,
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

  RAISE NOTICE 'Created Footer module for checkout with ID: %', footer_module_id;

  -- Update the checkout page's module_order
  UPDATE cms_pages
  SET module_order = jsonb_build_array(
    main_menu_module_id::text,
    footer_module_id::text
  )
  WHERE id = checkout_page_id;

  RAISE NOTICE 'Updated module order for checkout page';

  -- Now fix the account page
  -- Delete old modules for account page except MainMenu and Footer
  DELETE FROM cms_modules
  WHERE page_id = (SELECT id FROM cms_pages WHERE path = '/account')
  AND type NOT IN ('MainMenu', 'Footer');

  RAISE NOTICE 'Cleaned up old account page modules';

  -- Get account page ID
  SELECT id INTO account_page_id FROM cms_pages WHERE path = '/account';

  -- Create CustomerProfile module for account page
  INSERT INTO cms_modules (page_id, type, content)
  VALUES (
    account_page_id,
    'CustomerProfile',
    jsonb_build_object(
      'title', 'Mi Cuenta',
      'description', 'Administra tu perfil y revisa tu historial de pedidos',
      'isSystemModule', true
    )
  )
  RETURNING id INTO profile_module_id;

  RAISE NOTICE 'Created CustomerProfile module with ID: %', profile_module_id;

  -- Update the account page's module_order to include CustomerProfile
  UPDATE cms_pages
  SET module_order = jsonb_build_array(
    (SELECT id::text FROM cms_modules WHERE page_id = account_page_id AND type = 'MainMenu' LIMIT 1),
    profile_module_id::text,
    (SELECT id::text FROM cms_modules WHERE page_id = account_page_id AND type = 'Footer' LIMIT 1)
  )
  WHERE id = account_page_id;

  RAISE NOTICE 'Updated module order for account page';
  RAISE NOTICE 'Checkout and Account pages CMS setup complete!';

END $$;
