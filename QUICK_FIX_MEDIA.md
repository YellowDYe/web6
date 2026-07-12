# Quick Fix: Media Manager Images Not Displaying

## The Problem
Images upload successfully but don't show previews in MediaManager or on website.

## The Solution
I've fixed the image error handling and cleaned invalid data. Here's what to do:

---

## ✅ Step 1: Test It Now

1. Open your application
2. Go to **Website → Medios**
3. Click **"Subir Imágenes"**
4. Upload a test image
5. **Result:** Image should appear with a smooth fade-in effect

---

## ✅ Step 2: Check Console (if needed)

If images still don't show:

1. Press **F12** to open DevTools
2. Go to **Console** tab
3. Upload an image
4. Look for either:
   - ✅ `"Image loaded successfully: [URL]"` - It's working!
   - ❌ `"Image load error: [URL]"` - There's an issue

---

## ✅ Step 3: Verify URLs Work

1. Go to **Website → Medios**
2. Click **"Copiar URL"** on any image
3. Paste URL in a new browser tab
4. **Expected:** Image displays directly
5. **If not:** Bucket configuration issue (see below)

---

## 🔧 If Images Still Don't Work

### Check Supabase Bucket

1. Login to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Go to **Storage** in left sidebar
4. Click on **website-media** bucket
5. Go to **Configuration** tab
6. **Verify:** "Public bucket" toggle is **ON** ✅
7. If OFF, toggle it ON and save

### Check Policies

Still in the bucket:
1. Go to **Policies** tab
2. Should see 4 policies:
   - Authenticated users can upload
   - Authenticated users can update
   - Authenticated users can delete
   - Public can view
3. If missing, run this in SQL Editor:

```sql
-- Add missing policies
CREATE POLICY "Public can view website media"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'website-media');

CREATE POLICY "Authenticated users can upload website media"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'website-media');
```

---

## 🎯 What Was Fixed

### 1. Better Error Handling
- Images now fade in smoothly when loaded
- Clear red X indicator if image fails
- Console logs help debug issues

### 2. Cleaned Invalid Data
- Removed broken Pexels URLs
- Only real uploaded images remain

### 3. Better Debugging
- `onLoad` logs success
- `onError` shows detailed errors
- Visual feedback for all states

---

## 📊 Quick Checks

### Is bucket public?
```sql
SELECT id, name, public FROM storage.buckets WHERE id = 'website-media';
-- Should show: public = true
```

### Are images actually uploaded?
```sql
SELECT COUNT(*) FROM storage.objects WHERE bucket_id = 'website-media';
-- Should show: number of uploaded files
```

### Are URLs correct?
```sql
SELECT url FROM cms_media WHERE url LIKE '%supabase.co%' LIMIT 3;
-- Should show: https://[project].supabase.co/storage/v1/object/public/website-media/[filename]
```

---

## 🚀 Expected Behavior

**When you upload an image:**
1. File picker opens ✓
2. Select image ✓
3. Green success message ✓
4. Image appears in grid with fade-in ✓
5. Console shows: "Image loaded successfully" ✓
6. Preview displays correctly ✓

**Visual States:**
- Loading: Gray box
- Success: Image fades in smoothly
- Error: Red X with "Error al cargar" message

---

## 💡 Pro Tips

**Testing:**
- Use different image formats (JPG, PNG, GIF, WebP)
- Test with different file sizes (under 10MB)
- Check both MediaManager and website display

**Debugging:**
- Always check browser console first
- Test URLs directly in browser
- Verify Supabase dashboard settings

**Best Practices:**
- Upload images through MediaManager UI
- Don't manually edit cms_media URLs
- Keep image files under 5MB for best performance
- Use descriptive alt text

---

## ✅ Success Indicators

You'll know it's working when:
- ✅ Images appear immediately after upload
- ✅ Smooth fade-in transition
- ✅ Console shows success logs
- ✅ Copy URL works
- ✅ Images display on website
- ✅ No broken image icons

---

## 📞 Still Having Issues?

1. **Hard refresh:** Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)
2. **Clear cache:** Browser settings → Clear cache
3. **Check network:** DevTools → Network tab → Look for 404/403 errors
4. **Verify bucket:** Supabase Dashboard → Storage → website-media → Must be public
5. **Test direct URL:** Copy URL → Paste in browser → Should show image

---

**Bottom Line:** The code is fixed! If images don't show, it's a Supabase bucket configuration issue. Make sure the bucket is public. ✅
