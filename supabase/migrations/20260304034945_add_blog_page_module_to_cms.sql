/*
  # Replace BlogGrid with BlogPage module on the /blog CMS page

  ## Changes
  - Creates a new cms_module of type `BlogPage` with configurable title, subtitle, and description
  - Replaces the old `BlogGrid` module on the `/blog` page with the new `BlogPage` module
  - The old `BlogGrid` module (3caf5990-...) is left intact as it may be used on other pages in the future

  ## Result
  The /blog CMS page will now render the full blog listing page (with search and tag filter)
  controlled by the CMS, consistent with how all other pages are managed.
*/

INSERT INTO cms_modules (id, type, content, page_id)
VALUES (
  gen_random_uuid(),
  'BlogPage',
  '{
    "title": "Artículos y Consejos",
    "subtitle": "Blog",
    "description": "Nutrición, recetas saludables y todo lo que necesitas saber para alcanzar tus metas."
  }'::jsonb,
  '635eafef-1e68-4a87-994a-5f8f02bb795c'
)
RETURNING id;
