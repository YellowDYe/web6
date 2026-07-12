/*
  # Seed CMS Media with Placeholder Images

  1. Creates beautiful SVG placeholder images as data URIs
  2. Inserts them into cms_media table
  3. Provides immediate working images for all module types
  
  Images created:
    - Logo (text-based SVG)
    - Hero background (gradient)
    - Delivery illustration (icon-based)
    - Benefits image (colorful gradient)
    - Contact image (circular gradient)
    - Plan card backgrounds (3 different colors)
    - Phone icon (already exists as SVG file)
*/

-- Clear existing media
DELETE FROM cms_media;

-- Insert SVG placeholder images
INSERT INTO cms_media (url, alt_text) VALUES
(
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjYwIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iNjAiIGZpbGw9IiNlOWZmOTMiIHJ4PSIxMCIvPjx0ZXh0IHg9IjEwMCIgeT0iMzgiIGZvbnQtc2l6ZT0iMjgiIGZvbnQtd2VpZ2h0PSJib2xkIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjMDAwIj5IT0xBIERJRVRBPC90ZXh0Pjwvc3ZnPg==',
  'Hola Dieta Logo'
),
(
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9Imhlcm8iIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPjxzdG9wIG9mZnNldD0iMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiNmZmNmZTM7c3RvcC1vcGFjaXR5OjEiIC8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdHlsZT0ic3RvcC1jb2xvcjojZmZiM2UzO3N0b3Atb3BhY2l0eToxIiAvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSI4MDAiIGhlaWdodD0iNjAwIiBmaWxsPSJ1cmwoI2hlcm8pIiByeD0iNDUiLz48L3N2Zz4=',
  'Hero Background'
),
(
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAwIiBoZWlnaHQ9IjYwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImRlbGl2ZXJ5IiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojYmZkNzMwO3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6I2UxZmU2YjtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNjAwIiBoZWlnaHQ9IjYwMCIgZmlsbD0idXJsKCNkZWxpdmVyeSkiIHJ4PSI0NSIvPjx0ZXh0IHg9IjMwMCIgeT0iMzIwIiBmb250LXNpemU9IjEyMCIgdGV4dC1hbmNob3I9Im1pZGRsZSI+8J+amiDwn5OmPC90ZXh0Pjwvc3ZnPg==',
  'Delivery Illustration'
),
(
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAwIiBoZWlnaHQ9IjgwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJlbmVmaXRzIiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojZTlmZjkzO3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6I2JmZDczMDtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNjAwIiBoZWlnaHQ9IjgwMCIgZmlsbD0idXJsKCNiZW5lZml0cykiIHJ4PSI0NSIvPjx0ZXh0IHg9IjMwMCIgeT0iNDIwIiBmb250LXNpemU9IjEyMCIgdGV4dC1hbmNob3I9Im1pZGRsZSI+4pyoIPCfkqs8L3RleHQ+PC9zdmc+',
  'Benefits Image'
),
(
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAwIiBoZWlnaHQ9IjYwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImNvbnRhY3QiPjxzdG9wIG9mZnNldD0iMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiNmZmI  zZTM7c3RvcC1vcGFjaXR5OjEiIC8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdHlsZT0ic3RvcC1jb2xvcjojZmY5MmRlO3N0b3Atb3BhY2l0eToxIiAvPjwvcmFkaWFsR3JhZGllbnQ+PC9kZWZzPjxjaXJjbGUgY3g9IjMwMCIgY3k9IjMwMCIgcj0iMzAwIiBmaWxsPSJ1cmwoI2NvbnRhY3QpIi8+PHRleHQgeD0iMzAwIiB5PSIzNDAiIGZvbnQtc2l6ZT0iMTIwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj7wn5OeIPCflqA8L3RleHQ+PC9zdmc+',
  'Contact Image'
),
(
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9InBsYW4xIiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojZTFmZTZiO3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6I2JmZDczMDtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0idXJsKCNwbGFuMSkiIHJ4PSI0NSIvPjwvc3ZnPg==',
  'Balance Plan Card'
),
(
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9InBsYW4yIiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojZmZjZmUzO3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6I2ZmYjNlMztzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0idXJsKCNwbGFuMikiIHJ4PSI0NSIvPjwvc3ZnPg==',
  'Fitness Plan Card'
),
(
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9InBsYW4zIiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojYmZkNzMwO3N0b3Atb3BhY2l0eToxIiAvPjxzdG9wIG9mZnNldD0iMTAwJSIgc3R5bGU9InN0b3AtY29sb3I6Izk4YzIyMDtzdG9wLW9wYWNpdHk6MSIgLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0idXJsKCNwbGFuMykiIHJ4PSI0NSIvPjwvc3ZnPg==',
  'Low Carb Plan Card'
);

-- Get the media IDs for reference
DO $$
DECLARE
  logo_id uuid;
  hero_bg_id uuid;
  delivery_id uuid;
  benefits_id uuid;
  contact_id uuid;
  plan1_id uuid;
  plan2_id uuid;
  plan3_id uuid;
BEGIN
  -- Get IDs
  SELECT id INTO logo_id FROM cms_media WHERE alt_text = 'Hola Dieta Logo';
  SELECT id INTO hero_bg_id FROM cms_media WHERE alt_text = 'Hero Background';
  SELECT id INTO delivery_id FROM cms_media WHERE alt_text = 'Delivery Illustration';
  SELECT id INTO benefits_id FROM cms_media WHERE alt_text = 'Benefits Image';
  SELECT id INTO contact_id FROM cms_media WHERE alt_text = 'Contact Image';
  SELECT id INTO plan1_id FROM cms_media WHERE alt_text = 'Balance Plan Card';
  SELECT id INTO plan2_id FROM cms_media WHERE alt_text = 'Fitness Plan Card';
  SELECT id INTO plan3_id FROM cms_media WHERE alt_text = 'Low Carb Plan Card';
  
  -- Log the IDs for reference
  RAISE NOTICE 'Logo ID: %', logo_id;
  RAISE NOTICE 'Hero BG ID: %', hero_bg_id;
  RAISE NOTICE 'Delivery ID: %', delivery_id;
  RAISE NOTICE 'Benefits ID: %', benefits_id;
  RAISE NOTICE 'Contact ID: %', contact_id;
  RAISE NOTICE 'Plan 1 ID: %', plan1_id;
  RAISE NOTICE 'Plan 2 ID: %', plan2_id;
  RAISE NOTICE 'Plan 3 ID: %', plan3_id;
END $$;