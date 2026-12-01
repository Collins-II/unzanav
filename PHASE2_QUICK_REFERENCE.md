# Phase 2 Components Quick Reference

## 🎨 Animation Types

```
fadeIn          - Fade in from transparent (300ms)
slideUp         - Slide up with fade (300ms)
slideDown       - Slide down with fade (300ms)
slideLeft       - Slide left with fade (300ms)
slideRight      - Slide right with fade (300ms)
scale           - Scale in with spring effect (300ms)
bounce          - Bounce entrance (500ms)
```

## 📦 Component Import Paths

### UI Components
```typescript
// All at once
import { AnimatedCard, Badge, Loader, Pagination, Modal, EmptyState } from '@/components/ui';

// Individual
import { AnimatedCard } from '@/components/ui/AnimatedCard';
import { Badge, Loader } from '@/components/ui/UtilityComponents';
import { ProfileSkeleton } from '@/components/ui/LoadingSkeletons';
```

### Notifications
```typescript
import { useToast } from '@/components/notifications';
```

## 🚀 Common Patterns

### Loading State
```tsx
import { StudentGridSkeleton } from '@/components/ui';

if (loading) return <StudentGridSkeleton count={6} />;
```

### Animated Card
```tsx
import { AnimatedCard } from '@/components/ui';

<AnimatedCard animation="slideUp" delay={100} hover className="p-6">
  <h2>Title</h2>
  <p>Content</p>
</AnimatedCard>
```

### Button with Loading
```tsx
import { AnimatedButton } from '@/components/ui';
import { Save } from 'lucide-react';

<AnimatedButton
  loading={isSaving}
  icon={<Save size={20} />}
  onClick={handleSave}
>
  Save
</AnimatedButton>
```

### Toast Notification
```tsx
const toast = useToast();

toast.success('Success!', 'Operation completed');
toast.error('Error!', 'Something went wrong');
toast.info('Info', 'Here\'s some information');
toast.warning('Warning!', 'Be careful');
```

### Status Badge
```tsx
import { Badge } from '@/components/ui';

<Badge variant="success">Active</Badge>
<Badge variant="warning" icon={<AlertIcon />}>Pending</Badge>
<Badge variant="error">Error</Badge>
```

### Empty State
```tsx
import { EmptyState } from '@/components/ui';

<EmptyState
  icon={<SearchIcon />}
  title="No results"
  message="Try different keywords"
  action={{ label: 'Clear', onClick: () => {} }}
/>
```

### Modal
```tsx
import { Modal } from '@/components/ui';

<Modal
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  title="Confirm"
  size="md"
  footer={<button>Confirm</button>}
>
  <p>Are you sure?</p>
</Modal>
```

### Pagination
```tsx
import { Pagination } from '@/components/ui';

<Pagination
  currentPage={page}
  totalPages={10}
  onPageChange={setPage}
  loading={false}
/>
```

## 💡 Pro Tips

### Stagger Multiple Cards
```tsx
{results.map((item, idx) => (
  <AnimatedCard key={item.id} delay={idx * 50} animation="slideUp">
    {/* content */}
  </AnimatedCard>
))}
```

### Custom Animation Timing
```tsx
<div
  className="animate-fade-in"
  style={{
    animationDelay: '200ms',
    animationDuration: '500ms',
  }}
>
  Content
</div>
```

### Loading Fallback
```tsx
{loading ? (
  <StudentGridSkeleton count={6} />
) : (
  <div className="grid grid-cols-3 gap-6">
    {students.map((s, i) => (
      <AnimatedCard key={s.id} delay={i * 50}>
        {/* card content */}
      </AnimatedCard>
    ))}
  </div>
)}
```

### Try-Catch with Toast
```tsx
try {
  await saveData();
  toast.success('Saved!');
} catch (err) {
  toast.error('Error', err.message);
} finally {
  setLoading(false);
}
```

## 🎯 Component Sizing Guide

| Variant | Use Case |
|---------|----------|
| sm | Chips, inline badges, small buttons |
| md | Form buttons, medium badges (default) |
| lg | Primary CTAs, full-width buttons |
| xl | Modals max-width |

## 🎨 Badge Variants

| Variant | Color | Use Case |
|---------|-------|----------|
| primary | Blue | Default, main actions |
| success | Green | Active, confirmed |
| warning | Yellow | Pending, caution |
| error | Red | Error, failure |
| info | Purple | Information, neutral |

## 📱 Responsive Breakpoints

```
sm: 640px
md: 768px
lg: 1024px
xl: 1280px
2xl: 1536px
```

Use Tailwind's responsive prefixes:
```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
```

## ⚡ Performance Best Practices

1. Use skeletons while loading
2. Animate on entrance, not on every render
3. Keep animation duration under 400ms
4. Stagger related items (50-150ms between)
5. Use CSS animations (not JavaScript)
6. Avoid animating layout properties
7. Test on slow networks and devices

## 🔧 Customization

### Custom Color Scheme
```tsx
<AnimatedCard className="p-6 bg-gradient-to-r from-purple-50 to-pink-50">
```

### Custom Animation Keyframes
Add to `globals.css`:
```css
@keyframes customSlide {
  from { transform: translateY(20px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

.animate-custom-slide {
  animation: customSlide 0.4s ease-out forwards;
}
```

## 📚 Full Documentation

See `PHASE2_COMPONENTS_DOCUMENTATION.md` for complete API reference.

## 🐛 Troubleshooting

**Animations not showing?**
- Check if `.animate-*` classes are in your HTML
- Verify Tailwind CSS is processing `globals.css`
- Test in browser DevTools (disable animations in Rendering tab)

**Toast not appearing?**
- Ensure ToastProvider wraps your app (check `app/providers.tsx`)
- Use `useToast()` hook inside `'use client'` components
- Check z-index (toast uses `z-50`)

**TypeScript errors?**
- Run `npm run typecheck`
- Clear `.next` folder and rebuild
- Check tsconfig.json `strict: true` setting

**Performance issues?**
- Use `React.memo()` for heavy components
- Lazy load modals with `dynamic()`
- Measure with Lighthouse and DevTools

## 📞 Support

For issues, refer to:
1. Component JSDoc comments
2. PHASE2_COMPONENTS_DOCUMENTATION.md
3. Example implementations in updated pages
4. Tailwind CSS documentation
