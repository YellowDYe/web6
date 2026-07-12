/*
  # Add published column to cms_pages

  ## Summary
  Adds a `published` boolean column to the `cms_pages` table to support
  draft/published workflow in the website admin CMS.

  ## Changes
  - `cms_pages` table:
    - New column: `published` (boolean, DEFAULT false) — controls whether
      a page is visible to visitors on the public website.

  ## Data Migration
  All existing pages are set to `published = true` so the live site is
  not disrupted by this change.

  ## Notes
  1. New pages created after this migration default to `published = false` (draft).
  2. An index is added on `published` to keep customer-facing queries fast.
  3. The admin always sees all pages regardless of published status.
  4. Customer-facing queries must filter `WHERE published = true` (handled in
     the application layer via websiteService and cmsApiDirect).
*/

ALTER TABLE cms_pages
  ADD COLUMN IF NOT EXISTS published boolean NOT NULL DEFAULT false;

UPDATE cms_pages SET published = true WHERE published = false;

CREATE INDEX IF NOT EXISTS idx_cms_pages_published ON cms_pages(published);
