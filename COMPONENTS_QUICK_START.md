# React Components Quick Start Guide

## 🚀 Getting Started (5 Minutes)

### 1. Import Components
```typescript
import { 
  ConnectionsList,
  AddConnectionButton,
  EndorsementBadge,
  StudentSearchBar,
  StudentResultsGrid,
  ConnectionStatusBadge 
} from '@/app/components';
```

### 2. Create a Networking Page
```typescript
'use client';

import { useState } from 'react';
import { 
  StudentSearchBar, 
  StudentResultsGrid,
  ConnectionsList,
  AddConnectionButton 
} from '@/app/components';

export default function NetworkingPage() {
  const [results, setResults] = useState([]);
  const [connections, setConnections] = useState([]);

  return (
    <div className="p-6 space-y-8">
      <h1 className="text-3xl font-bold">My Network</h1>
      
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">My Connections</h2>
        <AddConnectionButton />
      </div>
      <ConnectionsList connections={connections} />

      <div>
        <h2 className="text-xl font-semibold mb-4">Find Students</h2>
        <StudentSearchBar onSearch={handleSearch} />
        <StudentResultsGrid results={results} />
      </div>
    </div>
  );
}
```

---

## 📝 Component Reference

### ConnectionsList
Display and manage user's connections.

```typescript
<ConnectionsList
  connections={connections}
  isLoading={loading}
  error={error}
  onAccept={handleAccept}
  onReject={handleReject}
  onRemove={handleRemove}
  onViewProfile={goToProfile}
  itemsPerPage={10}
/>
```

**Key Props:**
- `connections: Connection[]` - Array of connection objects
- `itemsPerPage: number` - Items per page (default: 10)
- `onAccept/onReject/onRemove` - Async callbacks
- `onViewProfile` - Profile navigation callback

---

### AddConnectionButton
Send connection requests with optional message.

```typescript
<AddConnectionButton
  onConnect={async (message) => {
    await api.sendRequest({ message });
  }}
  onSuccess={() => toast.success('Sent!')}
  onError={(err) => toast.error(err)}
/>
```

**Key Props:**
- `onConnect: (message?) => Promise<void>` - Send request handler
- `onSuccess/onError` - Callback handlers
- **Features:** Modal, message input, toast notifications

---

### EndorsementBadge
Display skill endorsements with top endorsers.

```typescript
<EndorsementBadge
  skillName="React"
  endorsementCount={5}
  endorsers={endorsers}
  currentUserId={user.id}
  onEndorse={async () => {
    await api.endorseSkill(skillId);
  }}
/>
```

**Key Props:**
- `skillName: string` - Skill name
- `endorsementCount: number` - Total endorsements
- `endorsers: Endorser[]` - Top 3 endorsers shown on hover
- `currentUserId: string` - Used to prevent self-endorsement

---

### StudentSearchBar
Search students with filters and debouncing.

```typescript
<StudentSearchBar
  onSearch={async (query, filters) => {
    const results = await api.searchStudents(query, filters);
    setResults(results);
  }}
  suggestedSkills={['Python', 'React', 'Web Design']}
  debounceDelay={300}
/>
```

**Key Props:**
- `onSearch: (query, filters) => Promise<void>` - Search handler
- `suggestedSkills: string[]` - Skill filter options
- **Filter Types:** Academic Standing, Programme, Skills
- **Features:** 300ms debouncing, collapsible filters

---

### StudentResultsGrid
Display search results as responsive grid.

```typescript
<StudentResultsGrid
  results={students}
  totalResults={100}
  currentPage={1}
  itemsPerPage={12}
  isLoading={loading}
  error={error}
  onPageChange={setPage}
  onSelectStudent={goToProfile}
/>
```

**Key Props:**
- `results: StudentProfile[]` - Student data
- `totalResults: number` - Total count for pagination
- `currentPage/itemsPerPage` - Pagination config
- **Features:** 3-column responsive grid, smart pagination

---

### ConnectionStatusBadge
Show connection status with action buttons.

```typescript
<ConnectionStatusBadge
  status="not_connected"
  onConnect={async () => api.sendRequest()}
  onAccept={async () => api.accept()}
  onCancel={async () => api.cancel()}
  onRemove={async () => api.remove()}
/>
```

**Key Props:**
- `status: 'connected' | 'pending' | 'requested' | 'not_connected'`
- Callbacks specific to current status
- **Features:** 4 status states, context-aware buttons

---

## 🔄 Data Flow Example

```
1. User searches students
   ↓
   StudentSearchBar receives query + filters
   ↓
   onSearch callback fires with debounce
   ↓
   Component calls API and updates state
   ↓

2. User clicks student result
   ↓
   StudentResultsGrid calls onSelectStudent
   ↓
   Navigate to student profile
   ↓

3. User views connection status
   ↓
   ConnectionStatusBadge shows current status
   ↓
   User clicks "Connect" button
   ↓
   AddConnectionButton modal opens
   ↓
   User submits with optional message
   ↓
   Toast notification shows success/error
   ↓

4. User manages connections
   ↓
   ConnectionsList displays all connections
   ↓
   Pending: Accept/Reject buttons
   Connected: Remove button
   ↓

5. User endorses skills
   ↓
   EndorsementBadge shows skill + count
   ↓
   User clicks endorse button (hover tooltip shows endorsers)
   ↓
   Count updates, button disabled
```

---

## 🎨 Styling Customization

All components use Tailwind CSS. Customize by:

1. **Change Colors**
   - Blue (#3B82F6): Primary actions
   - Green (#10B981): Success
   - Red (#EF4444): Danger
   - Yellow (#F59E0B): Warning

2. **Adjust Spacing**
   - Components use standard Tailwind spacing
   - Override via parent container classes

3. **Responsive Tweaks**
   - Grid: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`
   - Adjust breakpoints in component className

---

## 🧪 Testing Components

### Unit Test Example
```typescript
import { render, screen } from '@testing-library/react';
import ConnectionStatusBadge from '@/app/components/ConnectionStatusBadge';

describe('ConnectionStatusBadge', () => {
  it('shows connect button when not connected', () => {
    render(<ConnectionStatusBadge status="not_connected" />);
    expect(screen.getByText('Connect')).toBeInTheDocument();
  });

  it('shows pending buttons when pending', () => {
    render(<ConnectionStatusBadge status="pending" />);
    expect(screen.getByText('Accept')).toBeInTheDocument();
  });
});
```

### Integration Test Example
```typescript
it('sends connection request on submit', async () => {
  const onConnect = jest.fn().mockResolvedValue(undefined);
  
  render(<AddConnectionButton onConnect={onConnect} />);
  
  const button = screen.getByText('Add Connection');
  await user.click(button);
  
  const input = screen.getByPlaceholderText(/Hi!/);
  await user.type(input, 'Let\'s connect!');
  
  const submit = screen.getByText('Send Request');
  await user.click(submit);
  
  expect(onConnect).toHaveBeenCalledWith('Let\'s connect!');
});
```

---

## 🔌 API Integration Checklist

For each component using API:

- [ ] Define API endpoints
- [ ] Handle loading states
- [ ] Handle error states
- [ ] Implement debouncing (SearchBar)
- [ ] Add error logging
- [ ] Add success notifications
- [ ] Test with mock API first
- [ ] Test with real API
- [ ] Handle edge cases (empty results, etc.)
- [ ] Add retry logic if needed

---

## 📱 Responsive Breakpoints

Components automatically adapt to:

| Breakpoint | Width | Columns |
|-----------|-------|---------|
| Mobile    | < 640px | 1 |
| Tablet    | 640-1024px | 2 |
| Desktop   | > 1024px | 3 |

No configuration needed - just works!

---

## ⚡ Performance Tips

1. **Memoization**
   - All components use `React.memo`
   - Components won't re-render unless props change

2. **Debouncing**
   - StudentSearchBar debounces at 300ms
   - Adjust `debounceDelay` prop if needed

3. **Pagination**
   - Use `itemsPerPage` to control load
   - Recommended: 10-15 items per page

4. **Lazy Loading**
   - Load results on demand
   - Show skeletons while fetching

---

## 🐛 Common Issues & Solutions

### "Component not rendering"
- Check if component is in `'use client'` section
- Verify all required props are passed
- Check console for TypeScript errors

### "Search isn't updating"
- Verify `onSearch` callback is passed
- Check debounce delay (default 300ms)
- Inspect network tab for API calls

### "Toast not showing"
- AddConnectionButton provides built-in toasts
- Position: fixed bottom-right corner
- Auto-dismiss after 3 seconds

### "Pagination not working"
- Verify `totalResults` prop value
- Check `onPageChange` callback
- Ensure `currentPage` state is updated

---

## 📚 Additional Resources

For more details, see:
- `COMPONENTS_DOCUMENTATION.md` - Full API reference
- `COMPONENTS_QUICK_REFERENCE.md` - Quick syntax guide
- `COMPONENTS_VERIFICATION_REPORT.md` - Verification details

---

## 🎯 Checklist Before Production

- [ ] All components imported
- [ ] API endpoints configured
- [ ] Loading states tested
- [ ] Error states tested
- [ ] Empty states tested
- [ ] Pagination tested
- [ ] Search debouncing works
- [ ] Toast notifications work
- [ ] Mobile responsive verified
- [ ] TypeScript compiles without errors
- [ ] No console warnings/errors
- [ ] User testing completed

---

## 💡 Tips & Tricks

1. **Combine Components**
   - Use StudentSearchBar + StudentResultsGrid together for discovery
   - Use ConnectionStatusBadge + ConnectionsList for management

2. **State Management**
   - Keep search results in component state or context
   - Share connection list across pages with provider

3. **Error Handling**
   - Wrap callbacks in try-catch
   - Pass error messages to component error props
   - Show user-friendly error toasts

4. **Customization**
   - Extend components via props when possible
   - Create wrapper components for domain-specific logic
   - Don't modify component source unless necessary

---

## 🚀 Ready to Build!

You now have everything needed to:
1. ✅ Understand what each component does
2. ✅ Know how to use each component
3. ✅ Integrate with your API
4. ✅ Test and verify functionality
5. ✅ Deploy to production

**Happy coding!** 🎉

---

**Last Updated:** December 2024
**React:** 19+
**Next.js:** 16+
**TypeScript:** 5+
