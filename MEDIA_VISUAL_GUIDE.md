# Media Manager - Visual State Guide

## What You'll See After the Fix

### ✅ Success State (Normal Operation)

```
┌─────────────────────────────────────────┐
│  MediaManager - Biblioteca de Medios    │
│                    [Subir Imágenes]     │
├─────────────────────────────────────────┤
│                                         │
│  ┌──────┐  ┌──────┐  ┌──────┐         │
│  │      │  │      │  │      │         │
│  │ 🖼️  │  │ 🖼️  │  │ 🖼️  │  ← Images fade in smoothly
│  │Image │  │Image │  │Image │         │
│  │      │  │      │  │      │         │
│  └──────┘  └──────┘  └──────┘         │
│  Alt text   Alt text   Alt text        │
│  [Copy][🗑] [Copy][🗑] [Copy][🗑]       │
│  Date       Date       Date             │
│                                         │
└─────────────────────────────────────────┘

Console Output:
✓ Image loaded successfully: https://[...]/image1.jpg
✓ Image loaded successfully: https://[...]/image2.jpg
✓ Image loaded successfully: https://[...]/image3.jpg
```

### ❌ Error State (If Image Fails to Load)

```
┌─────────────────────────────────────────┐
│  MediaManager - Biblioteca de Medios    │
├─────────────────────────────────────────┤
│                                         │
│  ┌──────┐  ┌──────┐                    │
│  │      │  │ ┌──┐ │                    │
│  │ 🖼️  │  │ │✗ │ │  ← Clear error indicator
│  │Image │  │ └──┘ │                    │
│  │      │  │Error │                    │
│  └──────┘  │cargar│                    │
│  [Copy][🗑] └──────┘                    │
│                                         │
└─────────────────────────────────────────┘

Console Output:
✓ Image loaded successfully: https://[...]/image1.jpg
✗ Image load error: https://[...]/broken-image.jpg
✗ Error details: [Event object]
```

### 📤 Upload State

```
Step 1: Click "Subir Imágenes"
┌─────────────────────────────────────────┐
│  [Subir Imágenes]  ← Click here         │
└─────────────────────────────────────────┘

Step 2: Select File
┌─────────────────────────────────────────┐
│  File Picker Opens                       │
│  ┌─────────────────────────────────────┐│
│  │ 📁 Select image file                ││
│  │ Allowed: JPG, PNG, GIF, WebP, SVG   ││
│  │ Max size: 10MB                      ││
│  └─────────────────────────────────────┘│
└─────────────────────────────────────────┘

Step 3: Upload Progress
┌─────────────────────────────────────────┐
│  [Subiendo...]  ← Button disabled       │
│                                         │
│  Processing upload...                   │
└─────────────────────────────────────────┘

Step 4: Success!
┌─────────────────────────────────────────┐
│  ✓ ¡1 archivo subido exitosamente!      │ ← Green notification
│     (Auto-dismisses after 5 seconds)     │
└─────────────────────────────────────────┘

Step 5: Image Appears
┌─────────────────────────────────────────┐
│  ┌──────┐                               │
│  │      │                               │
│  │ 🆕  │  ← New image fades in          │
│  │Image │                               │
│  │      │                               │
│  └──────┘                               │
│  Filename                                │
│  [Copy][🗑]                              │
│  Just now                                │
└─────────────────────────────────────────┘
```

### 🔍 Loading State (Initial Page Load)

```
┌─────────────────────────────────────────┐
│  MediaManager - Biblioteca de Medios    │
├─────────────────────────────────────────┤
│                                         │
│            Cargando medios...           │ ← Gray text
│                                         │
└─────────────────────────────────────────┘
```

### 📭 Empty State (No Images)

```
┌─────────────────────────────────────────┐
│  MediaManager - Biblioteca de Medios    │
│                    [Subir Imágenes]     │
├─────────────────────────────────────────┤
│                                         │
│              📤                         │
│                                         │
│   No hay archivos de medios             │
│   Sube algunos archivos para comenzar   │
│                                         │
└─────────────────────────────────────────┘
```

## Browser Console Messages

### Successful Operations

```javascript
// When page loads
"Loading media..."

// When images load successfully
"Image loaded successfully: https://hkpjbcovnrckihmxqytr.supabase.co/storage/v1/object/public/website-media/1764645653217-tm2xo3.jpg"
"Image loaded successfully: https://hkpjbcovnrckihmxqytr.supabase.co/storage/v1/object/public/website-media/1764645141635-ppaciom.gif"

// When upload starts
"Starting upload for file: image.jpg Size: 45000 Type: image/jpeg"
"Current user: abc-123-def"
"Using storage bucket: website-media"
"Uploading to path: 1764650000000-xyz123.jpg"

// When upload completes
"File uploaded successfully, getting public URL..."
"Public URL generated: https://[...]/1764650000000-xyz123.jpg"
"Saving to cms_media table..."
"Media record saved successfully: {id: '...', url: '...', ...}"
```

### Error Operations

```javascript
// Image load error
"Image load error: https://[...]/broken-image.jpg"
"Error details: Event {isTrusted: true, ...}"

// Upload error (wrong file type)
"Error subiendo test.pdf: Tipo de archivo application/pdf no soportado. Use: JPG, PNG, GIF, WebP o SVG."

// Upload error (file too large)
"Error subiendo huge-image.jpg: El archivo huge-image.jpg es muy grande. Tamaño máximo: 10MB."

// General error
"Error loading media: [error details]"
"Error uploading files: [error message]"
```

## Keyboard Shortcuts

```
F12             → Open DevTools
Ctrl+Shift+R    → Hard refresh (Windows)
Cmd+Shift+R     → Hard refresh (Mac)
Ctrl+Shift+C    → Inspect element
Ctrl+K          → Clear console
```

## Image Card States

### Normal Image Card

```
┌─────────────────────┐
│                     │
│      🖼️ Image      │  ← Smooth fade-in
│                     │
├─────────────────────┤
│ Alt text here       │  ← Truncated if long
│ [Copy URL] [🗑]     │  ← Action buttons
│ Dec 2, 2025         │  ← Upload date
└─────────────────────┘
```

### Broken Image Card

```
┌─────────────────────┐
│       ┌────┐        │
│       │ ✗  │        │  ← Red X in red box
│       └────┘        │
│   Error al cargar   │  ← Red error text
├─────────────────────┤
│ Alt text here       │
│ [Copy URL] [🗑]     │  ← Still functional
│ Dec 2, 2025         │
└─────────────────────┘
```

### Non-Image File Card

```
┌─────────────────────┐
│      ┌────┐         │
│      │SVG │         │  ← File extension
│      └────┘         │
│   filename.svg      │
├─────────────────────┤
│ Alt text here       │
│ [Copy URL] [🗑]     │
│ Dec 2, 2025         │
└─────────────────────┘
```

## Color Coding

```
✅ Green   = Success (notifications, confirmations)
❌ Red     = Error (failed loads, error messages)
🔵 Blue    = Info (loading states)
⚪ Gray    = Neutral (empty states, placeholders)
```

## Timing

```
Image fade-in:        0.3 seconds (smooth transition)
Success notification: 5 seconds (auto-dismiss)
Error notification:   Stays until next action
Copy feedback:        2 seconds ("Copiado" message)
```

## Interactive Elements

```
[Subir Imágenes]     → Opens file picker
[Copy URL]           → Copies to clipboard, shows "Copiado" for 2s
[🗑]                 → Deletes media (with confirmation)
Image click          → (No action in current version)
```

## Network Tab (DevTools)

### Successful Upload

```
Request URL: https://hkpjbcovnrckihmxqytr.supabase.co/storage/v1/object/website-media/[filename]
Method: POST
Status: 200 OK
Type: xhr
```

### Successful Image Load

```
Request URL: https://hkpjbcovnrckihmxqytr.supabase.co/storage/v1/object/public/website-media/[filename]
Method: GET
Status: 200 OK
Type: img
Size: 45.2 KB
```

### Failed Image Load

```
Request URL: https://[...]/broken-image.jpg
Method: GET
Status: 404 Not Found
Type: img
```

## Summary

**What improved:**
- ✅ Smooth fade-in transitions (was: instant display)
- ✅ Clear error states (was: just hidden)
- ✅ Console debugging logs (was: minimal logging)
- ✅ Visual feedback on all states (was: unclear)

**User experience:**
- More professional appearance
- Clearer error communication
- Easier to debug issues
- Better loading feedback

**Developer experience:**
- Console logs show success/failure
- Error details help troubleshooting
- Easy to identify broken URLs
- Clear visibility into upload flow
