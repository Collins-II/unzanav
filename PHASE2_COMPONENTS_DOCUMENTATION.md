# Phase 2: Enhanced UI Components & Animations

## Overview

This documentation covers the new UI components and animations added in Phase 2 of the UNZA Navigator platform. All components follow React 19+ best practices with TypeScript strict mode and work seamlessly with Tailwind CSS v4.

## Table of Contents

1. [Loading Skeletons](#loading-skeletons)
2. [Animated Components](#animated-components)
3. [Utility Components](#utility-components)
4. [Custom Animations](#custom-animations)
5. [Usage Examples](#usage-examples)

---

## Loading Skeletons

Skeleton loaders provide visual feedback while content is loading.

### Available Skeletons

#### `ProfileSkeleton`
Full page skeleton for profile pages.

```tsx
import { ProfileSkeleton } from '@/components/ui/LoadingSkeletons';

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);
  
  if (loading) return <ProfileSkeleton />;
  // ... rest of component
}
```

#### `StudentCardSkeleton`
Single student card skeleton.

```tsx
<StudentCardSkeleton />
```

#### `StudentGridSkeleton`
Grid of multiple student card skeletons.

```tsx
<StudentGridSkeleton count={6} />
```

#### `TableSkeleton`
Full table skeleton with customizable rows and columns.

```tsx
<TableSkeleton rows={10} columns={6} />
```

#### `StatsGridSkeleton`
Four stats cards in a grid.

```tsx
<StatsGridSkeleton count={4} />
```

#### `PageHeaderSkeleton`
Page header with title and filters skeleton.

```tsx
<PageHeaderSkeleton />
```

---

## Animated Components

### `AnimatedCard`

Animated card component with entrance animations.

**Props:**
- `animation`: 'fadeIn' | 'slideUp' | 'slideDown' | 'slideLeft' | 'slideRight' | 'scale' | 'bounce'
- `delay`: number (milliseconds)
- `duration`: number (milliseconds, default: 300)
- `className`: string
- `onClick`: () => void
- `hover`: boolean (default: true)
- `children`: ReactNode

**Example:**
```tsx
import { AnimatedCard } from '@/components/ui/AnimatedCard';

export default function Component() {
  return (
    <AnimatedCard
      animation="slideUp"
      delay={100}
      hover
      className="p-6"
    >
      <h2>Welcome</h2>
      <p>This card slides up with a hover effect</p>
    </AnimatedCard>
  );
}
```

### `AnimatedButton`

Button with loading state, variants, and icons.

**Props:**
- `variant`: 'primary' | 'secondary' | 'danger' (default: 'primary')
- `size`: 'sm' | 'md' | 'lg' (default: 'md')
- `loading`: boolean
- `icon`: ReactNode
- `children`: ReactNode
- All standard button HTML attributes

**Example:**
```tsx
import { AnimatedButton } from '@/components/ui/AnimatedCard';
import { Save } from 'lucide-react';

export default function Component() {
  const [loading, setLoading] = useState(false);

  return (
    <AnimatedButton
      variant="primary"
      size="lg"
      loading={loading}
      icon={<Save size={20} />}
      onClick={async () => {
        setLoading(true);
        // ... save logic
        setLoading(false);
      }}
    >
      Save Changes
    </AnimatedButton>
  );
}
```

### `FadeIn`

Simple fade-in animation wrapper.

**Props:**
- `delay`: number (milliseconds)
- `duration`: number (milliseconds, default: 300)
- `className`: string
- `children`: ReactNode

**Example:**
```tsx
<FadeIn delay={100}>
  <div>Content fades in after 100ms</div>
</FadeIn>
```

### `StaggerContainer`

Staggered animation for multiple children.

**Props:**
- `children`: ReactNode[]
- `delay`: number (initial delay in milliseconds)
- `staggerDelay`: number (delay between children in milliseconds, default: 100)
- `className`: string

**Example:**
```tsx
<StaggerContainer delay={0} staggerDelay={100}>
  <CardOne />
  <CardTwo />
  <CardThree />
</StaggerContainer>
```

### `AnimatedList`

List component with staggered animations.

**Props:**
- `children`: ReactNode[]
- `animation`: AnimationType (default: 'slideUp')
- `staggerDelay`: number (default: 100)
- `itemDuration`: number (default: 300)
- `className`: string

---

## Utility Components

### `Modal`

Animated modal dialog component.

**Props:**
- `isOpen`: boolean
- `onClose`: () => void
- `title`: string
- `children`: ReactNode
- `footer`: ReactNode (optional)
- `size`: 'sm' | 'md' | 'lg' | 'xl' (default: 'md')
- `closeButton`: boolean (default: true)

**Example:**
```tsx
import { Modal } from '@/components/ui/UtilityComponents';

const [isOpen, setIsOpen] = useState(false);

<Modal
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  title="Confirm Action"
  size="md"
  footer={
    <div className="flex gap-2">
      <button onClick={() => setIsOpen(false)}>Cancel</button>
      <button className="bg-blue-600 text-white px-4 py-2 rounded">Confirm</button>
    </div>
  }
>
  <p>Are you sure you want to continue?</p>
</Modal>
```

### `Pagination`

Enhanced pagination component with animation.

**Props:**
- `currentPage`: number
- `totalPages`: number
- `onPageChange`: (page: number) => void
- `loading`: boolean (optional)

**Example:**
```tsx
import { Pagination } from '@/components/ui/UtilityComponents';

const [page, setPage] = useState(0);

<Pagination
  currentPage={page}
  totalPages={10}
  onPageChange={setPage}
  loading={false}
/>
```

### `EmptyState`

Empty state illustration with action button.

**Props:**
- `icon`: ReactNode
- `title`: string
- `message`: string
- `action`: { label: string; onClick: () => void } (optional)

**Example:**
```tsx
import { EmptyState } from '@/components/ui/UtilityComponents';
import { Search } from 'lucide-react';

<EmptyState
  icon={<Search className="w-16 h-16" />}
  title="No results found"
  message="Try adjusting your search criteria"
  action={{
    label: 'Clear filters',
    onClick: () => setFilters({}),
  }}
/>
```

### `Badge`

Status badge with variants.

**Props:**
- `variant`: 'primary' | 'success' | 'warning' | 'error' | 'info' (default: 'primary')
- `size`: 'sm' | 'md' (default: 'md')
- `icon`: ReactNode (optional)
- `children`: ReactNode

**Example:**
```tsx
import { Badge } from '@/components/ui/UtilityComponents';

<Badge variant="success">Active</Badge>
<Badge variant="warning" icon={<AlertIcon />}>Pending</Badge>
```

### `Loader`

Animated loading spinner.

**Props:**
- `size`: 'sm' | 'md' | 'lg' (default: 'md')
- `fullscreen`: boolean (default: false)

**Example:**
```tsx
import { Loader } from '@/components/ui/UtilityComponents';

// Small inline loader
<Loader size="sm" />

// Fullscreen loader
<Loader size="lg" fullscreen />
```

---

## Custom Animations

All animations are defined in `app/globals.css` and use pure CSS/Tailwind.

### Available Animation Classes

| Class | Animation | Duration |
|-------|-----------|----------|
| `.animate-fade-in` | Fade in from transparent | 300ms |
| `.animate-slide-up` | Slide up with fade | 300ms |
| `.animate-slide-down` | Slide down with fade | 300ms |
| `.animate-slide-left` | Slide left with fade | 300ms |
| `.animate-slide-right` | Slide right with fade | 300ms |
| `.animate-scale-in` | Scale in with fade | 300ms |
| `.animate-bounce-in` | Bounce entrance | 500ms |

### Custom Delay & Duration

```tsx
<div
  className="animate-fade-in"
  style={{
    animationDelay: '100ms',
    animationDuration: '500ms',
  }}
>
  Content
</div>
```

---

## Usage Examples

### Example 1: Animated Student Card

```tsx
import { AnimatedCard } from '@/components/ui/AnimatedCard';
import { Badge } from '@/components/ui/UtilityComponents';

export function StudentCard({ student, index }) {
  return (
    <AnimatedCard
      animation="slideUp"
      delay={index * 50}
      hover
      className="p-6"
    >
      <h3 className="text-lg font-bold mb-2">{student.name}</h3>
      <Badge variant="primary">{student.major}</Badge>
      <p className="text-sm text-gray-600 mt-4">{student.bio}</p>
    </AnimatedCard>
  );
}
```

### Example 2: Loading States

```tsx
import { StudentGridSkeleton } from '@/components/ui/LoadingSkeletons';
import { useToast } from '@/components/notifications';

export default function StudentsPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState([]);

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const res = await fetch('/api/students');
        const data = await res.json();
        setStudents(data);
        toast.success('Students loaded', 'Found ' + data.length + ' students');
      } catch (err) {
        toast.error('Failed to load', 'Please try again');
      } finally {
        setLoading(false);
      }
    };

    fetchStudents();
  }, []);

  if (loading) return <StudentGridSkeleton count={6} />;

  return (
    <div className="grid grid-cols-3 gap-6">
      {students.map((s, i) => (
        <StudentCard key={s.id} student={s} index={i} />
      ))}
    </div>
  );
}
```

### Example 3: Toast Notifications

```tsx
import { useToast } from '@/components/notifications';

export function MyComponent() {
  const toast = useToast();

  const handleSave = async () => {
    try {
      await saveData();
      toast.success('Saved!', 'Your changes have been saved');
    } catch (err) {
      toast.error('Error', 'Failed to save changes');
    }
  };

  return (
    <button onClick={handleSave}>Save</button>
  );
}
```

---

## Best Practices

1. **Use skeletons while loading** - Provides better perceived performance
2. **Animate on entrance** - Use `slideUp` or `fadeIn` for page elements
3. **Stagger related items** - Use `StaggerContainer` for lists
4. **Toast for feedback** - Use for success/error/info messages
5. **Avoid over-animation** - Keep animations to 300ms or less
6. **Semantic HTML** - Buttons remain buttons, links remain links
7. **Accessibility** - All animations respect `prefers-reduced-motion`

---

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS 14+, Android 5+)

All animations use standard CSS and work without JavaScript fallbacks for essential functionality.

---

## Performance Notes

- Animations use GPU acceleration (transform, opacity)
- No layout shifts during animations
- Skeletons use CSS for minimal overhead
- Lazy loading supported for images and components
- Full SSR compatibility with Next.js 16+

---

For more information, refer to individual component files in `components/ui/`.
