# Dashboard Navbar & Sidebar Design

## Overview

This document describes the new **Dashboard Navbar** and **Sidebar** components that provide a clean, smart, and modern UI/UX for UNZA Navigator students.

## Components

### 1. DashboardNavbar (`DashboardNavbar.tsx`)

A sticky navigation bar at the top of the page featuring:

- **Brand Logo**: UNZA Navigator logo with green-colored branding
- **Navigation Links** (hidden on mobile, shown on tablet+): 
  - Navigate
  - Bookings
  - Timetable
  - Study Circles
- **Right Section**:
  - **Notifications Bell**: Shows unread notification count
  - **Settings Icon**: Quick access to settings
  - **User Profile Dropdown**: 
    - User avatar with initials (e.g., "J" for John)
    - User name (first name visible)
    - Dropdown menu with:
      - Dashboard link
      - Profile link
      - Log out button

**Styling**:
- Background: White with subtle backdrop blur (`backdrop-blur-sm`)
- Border: Light emerald-100 bottom border
- Shadow: Soft shadow for depth
- Responsive: Fully responsive with mobile-first approach

### 2. DashboardSidebar (`DashboardSidebar.tsx`)

A fixed left sidebar (desktop only) containing organized navigation grouped by sections:

#### Navigation Sections:
1. **Main**
   - Home
   - Campus Map
   - Room Bookings (with "Pro" badge)

2. **Academic**
   - Timetable
   - Assessments
   - Exam Prep

3. **Community**
   - Study Circles
   - Mentorship
   - Network
   - Leaderboard

4. **Career**
   - Internships
   - Opportunities
   - Career Advisor

5. **Other**
   - Services
   - Settings

#### Features:
- **Collapsible Sections**: Click section headers to expand/collapse
- **Active State Indicator**: Current page highlighted with emerald background
- **Smart Icons**: Each menu item has an icon for quick visual recognition
- **Badges**: Special items marked with badges (e.g., "Pro" for premium features)
- **Pro Tip Section**: Footer with helpful tips for students
- **Smooth Transitions**: All hover and active states have smooth transitions

**Styling**:
- Background: Light slate-50
- Width: 256px (w-64)
- Border: Right border with slate-200
- Active Items: Emerald background (`bg-emerald-100`, `text-emerald-800`)
- Hover State: Slate background (`hover:bg-slate-200`)

### 3. MobileSidebar

A mobile-optimized version of the sidebar that appears as an overlay on smaller screens.

**Features**:
- **Overlay Backdrop**: Semi-transparent dark overlay
- **Touch-friendly**: Larger touch targets for mobile
- **Auto-close**: Closes when navigation link is clicked
- **Responsive**: Only shown on screens smaller than `md` breakpoint

### 4. DashboardLayout (`DashboardLayout.tsx`)

A wrapper component that combines the navbar and sidebar for easy integration into pages.

**Usage**:
```tsx
import { DashboardLayout } from '@/components/dashboard';

export default function MyPage() {
  return (
    <DashboardLayout>
      <div>Your page content here</div>
    </DashboardLayout>
  );
}
```

### 5. DashboardLayoutV2 (`DashboardLayoutV2.tsx`)

An enhanced version of DashboardLayout with additional features:
- Mobile menu button for opening/closing sidebar
- Better state management
- Route-aware sidebar closing

## Design System

### Colors

- **Primary**: Emerald (`#059669`)
- **Active State**: Emerald-100 (`#d1fae5`) with emerald-800 (`#065f46`) text
- **Background**: Slate-50 (`#f8fafc`)
- **Borders**: Slate-200 (`#e2e8f0`)
- **Text**: Slate-700/800 for primary, slate-600 for secondary

### Typography

- **Headers**: Bold font weight (font-bold, font-semibold)
- **Navigation Items**: Medium font weight (font-medium)
- **Small Text**: Uppercase, tracking-wider for section headers
- **Font Sizes**: Tailwind defaults (sm, base, lg, etc.)

### Spacing & Layout

- **Navbar Height**: `h-16` (64px)
- **Sidebar Width**: `w-64` (256px)
- **Padding**: Consistent 3-4 units for inner spacing
- **Gap**: 2-3 units between navigation items

## Usage Examples

### Integration into Existing Pages

#### Example 1: Dashboard Page
```tsx
'use client';

import { DashboardLayout } from '@/components/dashboard';
import DashboardPage from './page';

export default function DashboardPageWithLayout() {
  return (
    <DashboardLayout>
      <DashboardPage />
    </DashboardLayout>
  );
}
```

#### Example 2: Bookings Page
```tsx
'use client';

import { DashboardLayout } from '@/components/dashboard';
import BookingsContent from './BookingsContent';

export default function BookingsPage() {
  return (
    <DashboardLayout>
      <BookingsContent />
    </DashboardLayout>
  );
}
```

### Using Individual Components

```tsx
import { DashboardNavbar, DashboardSidebar } from '@/components/dashboard';

export default function CustomLayout() {
  return (
    <>
      <DashboardNavbar />
      <div className="flex">
        <DashboardSidebar />
        <main className="flex-1 md:ml-64">
          {/* Your content */}
        </main>
      </div>
    </>
  );
}
```

## Responsive Design

### Breakpoints

- **Mobile** (`max-md`): 
  - Navbar full width
  - Sidebar hidden by default (overlay mode)
  - Menu button visible
  
- **Tablet** (`md`):
  - Navbar full width
  - Sidebar fixed on left (w-64)
  - Menu button hidden
  
- **Desktop** (`lg+`):
  - Full layout with navbar and sidebar
  - Maximum content width for readability

## Accessibility Features

- **ARIA Labels**: Proper labels for buttons and navigation
- **Focus States**: Clear focus outlines on interactive elements
- **Keyboard Navigation**: Full support for keyboard navigation
- **Screen Readers**: Semantic HTML and ARIA attributes
- **Color Contrast**: WCAG AA compliant color contrasts
- **Touch Targets**: Minimum 44px height for touch targets on mobile

## Customization

### Adding New Navigation Items

Edit the `NAV_SECTIONS` array in `DashboardSidebar.tsx`:

```tsx
const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Main',
    items: [
      // Add new item here
      { 
        href: '/new-page', 
        label: 'New Page', 
        icon: <Icon className="h-5 w-5" />,
        badge: 'New'  // Optional
      },
    ],
  },
  // ... other sections
];
```

### Changing Colors

Update the Tailwind classes in component files:

```tsx
// Before
className="bg-emerald-100 text-emerald-800"

// After
className="bg-blue-100 text-blue-800"
```

### Adjusting Sidebar Width

```tsx
// In DashboardSidebar.tsx
<aside className="hidden md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:w-80"> {/* Change w-64 to w-80 */}
```

## Performance Considerations

- **Lightweight Components**: Minimal dependencies, optimized bundle size
- **Client-side Rendering**: Uses `'use client'` for interactivity
- **Memoization**: Uses `useMemo` and `useCallback` where appropriate
- **Lazy Rendering**: Sections only render when expanded
- **CSS-based Animations**: Smooth transitions using Tailwind utilities

## Browser Support

- Chrome/Edge: Latest 2 versions
- Firefox: Latest 2 versions
- Safari: Latest 2 versions
- Mobile browsers: iOS Safari 14+, Chrome Android latest

## Migration Guide

### From Old Navbar to New

If you're currently using `CampusNavbar`, you can migrate to the new `DashboardNavbar`:

```tsx
// Old
import { CampusNavbar } from '@/components/ui/CampusNavbar';

// New
import { DashboardNavbar } from '@/components/dashboard';
```

The new navbar provides:
- Better organization
- User profile dropdown
- Settings shortcut
- Improved mobile experience

## Future Enhancements

- [ ] Dark mode support
- [ ] Customizable theme colors
- [ ] Collapsible sidebar with icon-only mode
- [ ] Keyboard shortcuts (press `?` for help)
- [ ] Recent items in sidebar
- [ ] User activity status indicator
- [ ] Animated transitions between sections

## Troubleshooting

### Sidebar Not Showing on Mobile
- Ensure `MobileSidebar` component is rendered in your layout
- Check that the sidebar state is properly managed with `useState`

### Active Link Not Highlighting
- Verify the `pathname` from `usePathname()` matches the `href` in navigation items
- Check that link prefixes are handled correctly (e.g., `/bookings` vs `/bookings/new`)

### Styling Issues
- Clear Next.js cache: `rm -rf .next`
- Restart development server
- Verify Tailwind CSS is properly configured in `tailwind.config.ts`

## Support

For issues or feature requests, please refer to the project documentation or contact the development team.
