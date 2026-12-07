# Dashboard Navbar & Sidebar - Implementation Guide

## 🚀 Quick Start

The new Dashboard Navbar and Sidebar components provide a modern, clean, and smart UI/UX experience designed specifically for UNZA students.

## 📁 Files Created

### New Components
- `components/dashboard/DashboardNavbar.tsx` - Top navigation bar
- `components/dashboard/DashboardSidebar.tsx` - Left sidebar with navigation
- `components/dashboard/DashboardLayout.tsx` - Basic layout wrapper
- `components/dashboard/DashboardLayoutV2.tsx` - Enhanced layout wrapper with mobile support
- `components/dashboard/DashboardShowcase.tsx` - Demo/showcase page
- `components/dashboard/index.ts` - Component exports

### Enhanced Components
- `components/homepage/EnhancedHomepage.tsx` - Modern homepage with new navbar/sidebar

### Documentation
- `DASHBOARD_NAVBAR_SIDEBAR_GUIDE.md` - Comprehensive design guide

## 🎨 Design Features

### Navbar (`DashboardNavbar`)
✅ Sticky navigation at the top
✅ UNZA Navigator logo with branding
✅ Center navigation links (responsive)
✅ Notification bell with unread count
✅ Settings shortcut icon
✅ User profile dropdown with avatar
✅ Smooth hover states and transitions
✅ Mobile-responsive design

### Sidebar (`DashboardSidebar`)
✅ Fixed left sidebar (desktop only)
✅ Organized navigation sections
✅ Collapsible menu sections
✅ Active state highlighting
✅ Smart icons for each menu item
✅ Badge support (Pro, New, etc.)
✅ Pro Tips footer section
✅ Smooth animations

### Mobile Sidebar (`MobileSidebar`)
✅ Overlay mode on small screens
✅ Dark backdrop
✅ Touch-friendly sizing
✅ Auto-closes on navigation
✅ Same organization as desktop version

## 🛠️ Installation & Setup

### Step 1: Import Components

```tsx
import { DashboardNavbar, DashboardSidebar } from '@/components/dashboard';
```

### Step 2: Create Layout Wrapper (Optional)

```tsx
import { DashboardLayout } from '@/components/dashboard';

export default function MyPage() {
  return (
    <DashboardLayout>
      {/* Your page content */}
    </DashboardLayout>
  );
}
```

### Step 3: Use Individual Components

```tsx
import { DashboardNavbar, DashboardSidebar } from '@/components/dashboard';

export default function Custom() {
  return (
    <>
      <DashboardNavbar />
      <div className="flex">
        <DashboardSidebar />
        <main className="flex-1 md:ml-64">
          {/* Content */}
        </main>
      </div>
    </>
  );
}
```

## 📱 Responsive Behavior

| Breakpoint | Navbar | Sidebar | Behavior |
|-----------|--------|---------|----------|
| Mobile (< md) | Full width | Overlay (hidden) | Menu button shows |
| Tablet (md) | Full width | Fixed left | Full sidebar visible |
| Desktop (lg+) | Full width | Fixed left | Full layout active |

## 🎯 Navigation Structure

```
Main
├── Home
├── Campus Map
└── Room Bookings (Pro badge)

Academic
├── Timetable
├── Assessments
└── Exam Prep

Community
├── Study Circles
├── Mentorship
├── Network
└── Leaderboard

Career
├── Internships
├── Opportunities
└── Career Advisor

Other
├── Services
└── Settings
```

## 🔧 Customization

### Add New Navigation Items

Edit `components/dashboard/DashboardSidebar.tsx`:

```tsx
const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Main',
    items: [
      { 
        href: '/new-page', 
        label: 'New Page', 
        icon: <Icon className="h-5 w-5" />,
        badge: 'New'  // Optional badge
      },
      // ... other items
    ],
  },
  // ... other sections
];
```

### Change Colors

Update Tailwind classes throughout components:

```tsx
// From
className="bg-emerald-100 text-emerald-800"

// To
className="bg-blue-100 text-blue-800"
```

### Adjust Sidebar Width

```tsx
// In DashboardSidebar.tsx
<aside className="hidden md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:w-80">
  {/* Change w-64 to desired width */}
```

### Customize Navbar Links

```tsx
// In DashboardNavbar.tsx
// Update the navigation links array to include/exclude routes
```

## 📊 Integration Examples

### Example 1: Dashboard Page

```tsx
'use client';

import { DashboardLayout } from '@/components/dashboard';
import DashboardPageContent from './DashboardPageContent';

export default function DashboardPage() {
  return (
    <DashboardLayout>
      <DashboardPageContent />
    </DashboardLayout>
  );
}
```

### Example 2: Bookings Page

```tsx
'use client';

import { DashboardNavbar, DashboardSidebar } from '@/components/dashboard';

export default function BookingsPage() {
  return (
    <>
      <DashboardNavbar />
      <div className="flex">
        <DashboardSidebar />
        <main className="flex-1 md:ml-64">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            {/* Bookings content */}
          </div>
        </main>
      </div>
    </>
  );
}
```

### Example 3: Custom Layout

```tsx
'use client';

import { usePathname } from 'next/navigation';
import { DashboardNavbar, DashboardSidebar } from '@/components/dashboard';

export default function CustomLayout({ children }) {
  const pathname = usePathname();
  
  // Show different layouts based on route
  if (pathname === '/login') return children;
  
  return (
    <>
      <DashboardNavbar />
      <div className="flex">
        <DashboardSidebar />
        <main className="flex-1 md:ml-64">
          {children}
        </main>
      </div>
    </>
  );
}
```

## 🎨 Color Scheme

```
Primary Colors:
- Emerald-600: #059669 (Primary action)
- Emerald-700: #047857 (Hover state)
- Emerald-100: #d1fae5 (Active background)
- Emerald-800: #065f46 (Active text)

Neutral Colors:
- White: #ffffff (Backgrounds)
- Slate-50: #f8fafc (Light backgrounds)
- Slate-100: #f1f5f9 (Hover backgrounds)
- Slate-200: #e2e8f0 (Borders)
- Slate-600: #475569 (Secondary text)
- Slate-700: #334155 (Primary text)
- Slate-900: #0f172a (Dark text)
```

## ♿ Accessibility Features

- ✅ WCAG AA compliant color contrast
- ✅ Keyboard navigation support
- ✅ ARIA labels and attributes
- ✅ Focus indicators
- ✅ Screen reader friendly
- ✅ Touch targets minimum 44px
- ✅ Semantic HTML structure

## 🚀 Performance Tips

1. **Code Splitting**: Components are lazy-loaded where appropriate
2. **Memoization**: React.memo used for expensive computations
3. **CSS-based Animations**: Smooth transitions using Tailwind utilities
4. **Bundle Size**: Lightweight components with minimal dependencies

## 🐛 Troubleshooting

### Sidebar not visible on mobile
- Check that `MobileSidebar` component is rendered
- Verify sidebar state is properly managed with `useState`

### Active link not highlighting
- Ensure `pathname` matches `href` in navigation items
- Check for trailing slashes inconsistencies

### Styling looks broken
- Clear Next.js cache: `rm -rf .next`
- Restart development server
- Verify Tailwind CSS config includes component paths

### Notifications not showing
- Ensure `NotificationBell` component is properly imported
- Check that `useNotifications` hook is configured

## 📚 Component API

### DashboardNavbar Props
- None (uses `useSession`, `usePathname`, `useNotifications`)

### DashboardSidebar Props
- None (uses `usePathname`)

### MobileSidebar Props
```tsx
interface MobileSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}
```

### DashboardLayout Props
```tsx
interface DashboardLayoutProps {
  children: ReactNode;
}
```

## 🔄 State Management

The components use:
- `useState` for local UI state (dropdown open/close, sidebar expansion)
- `usePathname` for active link highlighting
- `useSession` for authentication state
- `useNotifications` for notification management

## 📱 Mobile First Approach

The components are designed with mobile-first methodology:
- Base styles for mobile
- `md:` and `lg:` prefixes for larger screens
- Touch-friendly sizing on all devices
- Optimized tap targets for mobile

## 🎯 Best Practices

1. **Always use the Layout wrapper** for consistent navbar/sidebar across pages
2. **Keep sidebar sections organized** - add new items to appropriate sections
3. **Test on mobile** - ensure responsive behavior works correctly
4. **Maintain color scheme** - use emerald green for primary actions
5. **Update documentation** - keep this guide in sync with changes

## 📖 Additional Resources

- Main Guide: `DASHBOARD_NAVBAR_SIDEBAR_GUIDE.md`
- Component Files: `components/dashboard/*.tsx`
- Demo Page: Visit `/dashboard-showcase` (when created)

## 🤝 Contributing

When adding new features:
1. Follow existing code style
2. Add proper TypeScript types
3. Update component documentation
4. Test on mobile and desktop
5. Maintain accessibility standards

## 📝 Version History

### v1.0.0 (Current)
- Initial release
- DashboardNavbar component
- DashboardSidebar component
- MobileSidebar component
- Layout wrappers
- Full documentation

## 📞 Support

For issues or questions:
1. Check the troubleshooting section
2. Review the component documentation
3. Inspect browser console for errors
4. Test with simplified component usage

---

**Last Updated**: December 2024
**Version**: 1.0.0
**Status**: Production Ready ✅
