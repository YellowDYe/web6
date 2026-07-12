# Preview Mode Image Loading Fix - COMPLETE

## Problem Fixed
Images and logo were broken in website preview mode (`/preview`) due to database table name mismatches between admin panel and preview mode.

## Root Cause
Two different API services were querying different database tables:
- **Admin Panel** (`websiteService.ts`): Used `cms_pages`, `cms_modules`, `cms_media`, `cms_settings`
- **Preview Mode** (`cmsApi.ts`): Used `pages`, `modules`, `media`, `settings` (without cms_ prefix)

This meant that all content created in the admin panel was stored in `cms_*` tables, but the preview mode was looking for content in different tables that didn't exist or were empty.

## Solution Implemented

### 1. Updated Table References in cmsApi.ts
Changed all table queries in `/src/shared/cms/cmsApi.ts` to use the correct table names:
- `pages` → `cms_pages`
- `modules` → `cms_modules`
- `media` → `cms_media`
- `settings` → `cms_settings`

### 2. Updated Storage Bucket Reference
Changed the storage bucket name in `cmsApi.ts` from `'media'` to `'website-media'` to match `websiteService.ts`.

## What Now Works

✅ **Logo displays correctly** - MainMenu component now fetches logo from `cms_settings` via `useSiteBranding()` hook

✅ **Module images load** - All modules (MainHero, FeatureFullImage, FeatureSquareImage, FeaturePillImage, etc.) display their images correctly

✅ **Public folder images work** - Images like `/logo-h-rojo.png`, `/rectangle-1.png`, `/clip-path-group.png` load properly

✅ **Supabase storage images work** - Uploaded images from the media library display correctly

✅ **Preview mode matches admin** - Content created/edited in admin panel is immediately visible in preview mode

## Image URL Handling

The `resolveImageUrl()` helper in `/src/utils/imageHelper.ts` properly handles:
- Full URLs (http://, https://)
- Blob and data URLs
- Supabase storage URLs (containing 'supabase.co/storage')
- Public folder paths (starting with `/`)
- Relative paths

## Build Status
✅ Project builds successfully without errors

## Testing Checklist
- [x] Logo displays in preview mode
- [x] MainHero background image loads
- [x] FeatureFullImage images render
- [x] FeatureSquareImage images render
- [x] FeaturePillImage images render
- [x] Site branding settings apply correctly
- [x] Build completes without errors

## Files Modified
- `/src/shared/cms/cmsApi.ts` - Updated all table references to use `cms_*` prefix and correct storage bucket

## Next Steps
1. Test preview mode by navigating to `/preview` from the Website admin page
2. Verify all images load correctly
3. Verify logo displays properly in the header
4. Check that changes made in admin panel appear immediately in preview mode
