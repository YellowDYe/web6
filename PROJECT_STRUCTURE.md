# Project Structure - Integrated Admin & Customer App

## Overview

This project integrates the admin management system with a customer-facing e-commerce website. Both parts share a common CMS (Content Management System) for managing website content.

## Route Structure

### Admin Routes (Staff Only)
- **Base**: `/`
- **Authentication**: Staff auth via Supabase
- **Examples**:
  - `/` - Admin dashboard
  - `/pedidos` - Orders management
  - `/clientes` - Customers management
  - `/menus` - Menu management
  - `/cocina` - Kitchen operations
  - `/website` - CMS management
  - `/admin` - System administration

### Customer Routes (Public)
- **Base**: `/shop`
- **Authentication**: Customer auth via Supabase
- **Examples**:
  - `/shop` - Customer home page (CMS-driven)
  - `/shop/login` - Customer login
  - `/shop/signup` - Customer registration
  - `/shop/account` - Customer account
  - `/shop/*` - Any CMS-defined page

### Preview Routes (Development)
- **Base**: `/preview`
- **Purpose**: Test website with full functionality in Bolt
- **Features**:
  - Full CMS rendering
  - Customer authentication testing
  - Real-time content updates
  - No auth required to access preview
  - Yellow banner indicating preview mode

## Directory Structure

```
/src
├── /admin                     # Admin-specific code (future)
├── /customer                  # Customer-facing code
│   ├── /components           # Customer UI components
│   │   └── /ui              # Reusable UI components (buttons, cards)
│   ├── /contexts            # Customer authentication context
│   ├── /hooks               # Customer hooks (useSiteBranding)
│   ├── /pages               # Customer pages
│   ├── /sections            # CMS section components
│   │   ├── /MainMenu        # Navigation menu
│   │   ├── /MainHero        # Hero section
│   │   ├── /Footer          # Footer section
│   │   └── ...              # Other sections
│   ├── /services            # Customer services (auth, etc.)
│   └── /types               # Customer TypeScript types
├── /shared                    # Shared between admin & customer
│   └── /cms                  # CMS system
│       ├── CMSRenderer.tsx  # Unified CMS rendering
│       └── cmsApi.ts        # CMS API functions
├── /components               # Admin components
├── /pages                    # Admin pages
├── /services                 # Admin services
├── /types                    # Admin types
└── /config                   # Configuration (Supabase, etc.)
```

## Key Files

### CMS System
- **`/src/shared/cms/CMSRenderer.tsx`** - Renders CMS modules for any route
- **`/src/shared/cms/cmsApi.ts`** - API functions for CMS operations
- Both admin and customer apps use these shared components

### Customer Authentication
- **`/src/customer/contexts/CustomerAuthContext.tsx`** - Customer auth context
- **`/src/customer/services/customerAuthService.ts`** - Customer auth service
- Separate from staff authentication system

### Customer Pages
- **`/src/customer/pages/CustomerHomePage.tsx`** - Main customer page renderer
- Uses CMS API to load and display content

### Preview System
- **`/src/pages/PublicPreview.tsx`** - Preview mode with full functionality
- Includes CustomerAuthProvider for testing auth flows
- Yellow banner indicates preview mode

## Environment Configuration

The `.env` file contains:
```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_anon_key
VITE_SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

## Development Workflow

1. **Admin edits content** at `/website` (CMS management)
2. **Preview changes** at `/preview` (full functionality)
3. **Test as customer** at `/shop` (production experience)
4. **Build and deploy** - both admin and customer in one app

## Future: Custom Domain

Currently: `sistema.holadieta.mx/shop`

To migrate to custom domain:
1. Update base path in environment
2. Configure reverse proxy or DNS
3. Update Vite build configuration

Example: `tienda.holadieta.mx` → customer site

## Benefits

1. **Single Codebase** - Easier maintenance and deployment
2. **Shared CMS** - One source of truth for content
3. **Full Preview** - Test everything in Bolt before deploying
4. **Clear Separation** - Admin vs customer routes clearly defined
5. **Flexible Deployment** - Easy to migrate to custom domain later
