# Gallery Module - Content Manager Guide

## Overview
The Gallery module allows you to create beautiful, responsive image galleries on your website. It supports multiple layout options and is fully customizable through the CMS.

## Accessing the Gallery Module

1. **Login to Admin Panel**: Navigate to `/admin/login` and sign in
2. **Go to Module Editor**: Click on "Modules" in the sidebar
3. **Select Page**: Choose the page where you want to add/edit a gallery
4. **Add Gallery Module**: Select "Gallery" from the module type dropdown

## Gallery Settings

### Basic Settings

| Field | Description | Default |
|-------|-------------|---------|
| **Title** | Main heading for the gallery section | "Meals Designed to Support Your Health Goals" |
| **Subtitle** | Descriptive text below the title | Auto-generated |
| **Background Color** | CSS class for background color | "bg-white" |

### Layout Options

| Layout Type | Description | Best For |
|-------------|-------------|----------|
| **Grid** | Items arranged in a responsive grid | Most galleries, product showcases |
| **Carousel** | Sliding image viewer with navigation | Featured content, hero galleries |
| **Masonry** | Pinterest-style staggered layout | Mixed content sizes |

### Display Settings

| Setting | Description | Options |
|---------|-------------|---------|
| **Items Per Page** | Number of items to show (grid/masonry only) | 1-20 |
| **Show Pagination** | Enable page navigation | true/false |
| **Columns** | Responsive column settings | Mobile: 1-3, Tablet: 1-4, Desktop: 1-6 |

## Managing Gallery Items

### Adding New Items

1. In the Module Editor, find the "items" array
2. Click to expand and add new items
3. Fill in the required fields:
   - **ID**: Unique identifier (auto-generated)
   - **Title**: Item name/heading
   - **Description**: Detailed description
   - **Image URL**: Link to the image file
   - **Image Alt**: Accessibility description
   - **Category** (optional): Grouping label

### Image Management

#### Uploading Images
1. Go to **Media Manager** in the admin panel
2. Click **Upload Files** and select your images
3. Copy the generated URL
4. Paste into the "Image URL" field in your gallery item

#### Image Requirements
- **Format**: JPG, PNG, WebP recommended
- **Size**: Minimum 800px width for best quality
- **Aspect Ratio**: 4:3 recommended for grid layouts
- **File Size**: Under 2MB for optimal loading

#### Image Optimization Tips
- Use compressed images for faster loading
- Provide descriptive alt text for accessibility
- Consider different aspect ratios for masonry layout

### Reordering Items

Gallery items are displayed in the order they appear in the CMS:

1. In the Module Editor, expand the "items" array
2. Use drag-and-drop to reorder items (if supported)
3. Or manually adjust the array order
4. Save changes

## Layout-Specific Guidelines

### Grid Layout
- **Best for**: Product catalogs, team photos, portfolio items
- **Responsive**: Automatically adjusts columns based on screen size
- **Pagination**: Shows set number of items per page
- **Hover Effects**: Items lift slightly on hover

### Carousel Layout
- **Best for**: Featured content, hero sections
- **Navigation**: Arrow buttons and dot indicators
- **Auto-play**: Not enabled by default
- **Touch Support**: Swipe gestures on mobile devices

### Masonry Layout
- **Best for**: Mixed content, blog-style galleries
- **Dynamic Heights**: Items can have different heights
- **Responsive**: Adjusts columns automatically
- **Pinterest-style**: Staggered, flowing layout

## Responsive Behavior

The Gallery module is fully responsive:

### Mobile (< 768px)
- Single column layout (customizable)
- Touch-friendly navigation
- Optimized image loading
- Stacked content

### Tablet (768px - 1024px)
- 2-column default (customizable)
- Touch and mouse support
- Balanced spacing

### Desktop (> 1024px)
- 3-column default (customizable)
- Hover effects enabled
- Full feature set

## Accessibility Features

The Gallery module includes:

- **Alt Text**: Required for all images
- **Keyboard Navigation**: Arrow keys for carousel
- **Screen Reader Support**: Proper ARIA labels
- **Focus Management**: Clear focus indicators
- **Semantic HTML**: Proper heading structure

## Performance Features

- **Lazy Loading**: Images load as they come into view
- **Image Optimization**: Automatic compression
- **Progressive Enhancement**: Works without JavaScript
- **Caching**: Browser caching for faster repeat visits

## Troubleshooting

### Common Issues

**Images not loading**
- Check image URL is correct and accessible
- Verify image file exists in Media Manager
- Ensure proper file permissions

**Layout looks broken**
- Check responsive column settings
- Verify CSS classes are correct
- Clear browser cache

**Pagination not working**
- Ensure "Show Pagination" is enabled
- Check "Items Per Page" setting
- Verify you have more items than the page limit

### Getting Help

1. Check the browser console for error messages
2. Verify all required fields are filled
3. Test with sample data first
4. Contact technical support if issues persist

## Best Practices

### Content Strategy
- Use consistent image sizes when possible
- Write descriptive, engaging titles
- Keep descriptions concise but informative
- Group related items with categories

### Performance
- Optimize images before uploading
- Use appropriate file formats (WebP when possible)
- Limit items per page for faster loading
- Test on different devices and connections

### User Experience
- Maintain consistent visual style
- Use clear, descriptive alt text
- Test keyboard navigation
- Ensure touch targets are large enough on mobile

### SEO
- Use descriptive file names for images
- Include relevant keywords in titles and descriptions
- Optimize alt text for search engines
- Use structured data when appropriate

## Advanced Customization

For developers who need to customize the Gallery module further:

### CSS Customization
- Override default styles in your theme
- Use CSS custom properties for colors
- Implement custom animations

### JavaScript Extensions
- Add custom event handlers
- Implement additional navigation options
- Create custom layout algorithms

### Integration Options
- Connect to external image services
- Implement dynamic loading from APIs
- Add social sharing features