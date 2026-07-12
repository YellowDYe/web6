# Structured Gallery Module - Content Manager Guide

## Overview
The Structured Gallery module displays images in a fixed 2×4 grid layout (2 rows, 4 columns) with short descriptions. This module is perfect for showcasing featured products, meals, or services in a consistent, organized format.

## Accessing the Structured Gallery Module

1. **Login to Admin Panel**: Navigate to `/admin/login` and sign in
2. **Go to Module Editor**: Click on "Modules" in the sidebar
3. **Select Page**: Choose the page where you want to add/edit a structured gallery
4. **Add Structured Gallery Module**: Select "StructuredGallery" from the module type dropdown

## Gallery Settings

### Basic Settings

| Field | Description | Default |
|-------|-------------|---------|
| **Title** | Main heading for the gallery section | "Our Featured Gallery" |
| **Subtitle** | Descriptive text below the title | "Discover our carefully curated collection" |
| **Background Color** | CSS class for background color | "bg-white" |

### Layout Specifications

- **Fixed Layout**: Always displays exactly 8 images in a 2×4 grid
- **Responsive**: Adjusts to 2×2 grid on mobile devices
- **Consistent Aspect Ratio**: All images maintain 4:3 aspect ratio
- **Automatic Ordering**: Images are displayed based on their order value (0-7)

## Managing Gallery Images

### Image Requirements

| Specification | Requirement |
|---------------|-------------|
| **Total Images** | Exactly 8 images (fills 2 rows × 4 columns) |
| **Image Format** | JPG, PNG, WebP recommended |
| **Aspect Ratio** | 4:3 recommended for best fit |
| **Resolution** | Minimum 800×600px for quality |
| **File Size** | Under 2MB for optimal loading |
| **Description Length** | 50-100 characters (automatically truncated) |

### Adding/Editing Images

1. **In the Module Editor**, expand the "images" array
2. **For each image slot (0-7)**, fill in:
   - **ID**: Unique identifier (e.g., "meal-1", "product-1")
   - **Image URL**: Link to the uploaded image
   - **Image Alt**: Accessibility description
   - **Description**: Short description (50-100 characters)
   - **Order**: Position in grid (0-7, where 0 is top-left, 7 is bottom-right)

### Image Upload Process

1. **Go to Media Manager** in the admin panel
2. **Upload your images** using the upload button
3. **Copy the generated URL** from the uploaded image
4. **Paste the URL** into the "imageUrl" field in your gallery
5. **Add descriptive alt text** for accessibility
6. **Write a short description** (will be truncated if over 100 characters)

### Grid Position Reference

The 2×4 grid positions are numbered as follows:

```
Row 1: [0] [1] [2] [3]
Row 2: [4] [5] [6] [7]
```

- **Position 0**: Top-left
- **Position 3**: Top-right  
- **Position 4**: Bottom-left
- **Position 7**: Bottom-right

## Responsive Behavior

### Mobile (< 768px)
- **Layout**: 2×2 grid (shows 4 images at a time)
- **Navigation**: Scroll to see all images
- **Spacing**: Reduced gaps for mobile optimization
- **Text**: Smaller font sizes for descriptions

### Tablet (768px - 1024px)
- **Layout**: Full 2×4 grid
- **Spacing**: Medium gaps between images
- **Touch**: Touch-friendly hover effects

### Desktop (> 1024px)
- **Layout**: Full 2×4 grid with optimal spacing
- **Effects**: Hover animations and shadow effects
- **Typography**: Full-size text and descriptions

## Content Guidelines

### Writing Effective Descriptions

**Good Examples:**
- "Grilled chicken with quinoa and vegetables - high protein meal"
- "Fresh salmon with asparagus - rich in omega-3 fatty acids"
- "Mediterranean salad with feta and olives - heart-healthy option"

**Avoid:**
- Descriptions over 100 characters (will be truncated)
- Generic descriptions like "Food item" or "Product image"
- Missing descriptions (creates poor user experience)

### Image Selection Tips

1. **Consistency**: Use similar lighting and style across all images
2. **Quality**: Ensure all images are high-resolution and clear
3. **Relevance**: Choose images that represent your content accurately
4. **Diversity**: Show variety while maintaining visual cohesion

## Accessibility Features

The Structured Gallery includes:

- **Alt Text**: Required for all images for screen readers
- **Semantic HTML**: Proper heading structure and landmarks
- **Keyboard Navigation**: Focus management for interactive elements
- **Loading States**: Clear indicators when images are loading
- **Error Handling**: Graceful fallbacks for broken images

## Performance Features

- **Lazy Loading**: Images load as they come into view
- **Loading Indicators**: Animated spinners while images load
- **Error Handling**: Placeholder shown for failed image loads
- **Optimized Rendering**: Efficient grid layout system
- **Progressive Enhancement**: Works without JavaScript

## Troubleshooting

### Common Issues

**Images not displaying**
- Verify image URLs are correct and accessible
- Check that images exist in the Media Manager
- Ensure proper file permissions

**Layout appears broken**
- Confirm you have exactly 8 images defined
- Check that order values are 0-7
- Verify responsive CSS classes are correct

**Descriptions cut off**
- Keep descriptions under 100 characters
- Use concise, descriptive language
- Test on different screen sizes

**Performance issues**
- Optimize image file sizes (under 2MB)
- Use appropriate image formats (WebP when possible)
- Check network connection and server response times

### Getting Help

1. **Check browser console** for error messages
2. **Verify all required fields** are filled correctly
3. **Test with sample data** first
4. **Contact technical support** if issues persist

## Best Practices

### Content Strategy
- **Plan your layout**: Decide which images go in which positions
- **Maintain consistency**: Use similar image styles and descriptions
- **Update regularly**: Keep content fresh and relevant
- **Test thoroughly**: Check on different devices and browsers

### Performance Optimization
- **Compress images** before uploading
- **Use modern formats** like WebP when supported
- **Optimize alt text** for both accessibility and SEO
- **Monitor loading times** and adjust as needed

### User Experience
- **Write clear descriptions** that add value
- **Use high-quality images** that represent your brand
- **Ensure accessibility** with proper alt text
- **Test on mobile devices** for optimal experience

## Advanced Tips

### Custom Styling
- Background colors can be customized using Tailwind CSS classes
- Spacing and borders follow the existing design system
- Hover effects are built-in but can be customized

### SEO Optimization
- Use descriptive file names for images
- Include relevant keywords in descriptions and alt text
- Ensure fast loading times for better search rankings
- Use structured data when appropriate

### Integration with Other Modules
- Works well above or below other content sections
- Maintains consistent spacing with other modules
- Follows the same responsive breakpoints as other components