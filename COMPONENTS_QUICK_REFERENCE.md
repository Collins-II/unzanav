# React Components Quick Reference

## Component Files Location
All components are located in: `app/components/`

## 6 Components Created

### 1. ConnectionsList.tsx (186 lines)
Search, filter, and manage connections with pagination.
- **Props:** connections, isLoading, error, callbacks (onAccept, onReject, onRemove, onViewProfile)
- **Features:** Search, pagination, status-aware actions

### 2. AddConnectionButton.tsx (123 lines)
Modal to send connection requests with optional message.
- **Props:** onConnect callback, loading state, success/error handlers
- **Features:** Modal, toast notifications, message textarea, 300 char limit

### 3. EndorsementBadge.tsx (91 lines)
Display skill with endorsement count and top endorsers.
- **Props:** skillName, endorsementCount, endorsers, onEndorse
- **Features:** Hover tooltip, endorse button, self-endorsement prevention

### 4. StudentSearchBar.tsx (167 lines)
Search with debouncing and multi-filter support.
- **Props:** onSearch callback, suggested skills, debounce delay
- **Features:** Debounced search, 3 filter types, skill pills, clear filters

### 5. StudentResultsGrid.tsx (174 lines)
Responsive grid of student profiles with pagination.
- **Props:** results, pagination, loading/error states, callbacks
- **Features:** 3-column responsive grid, pagination, empty/error states

### 6. ConnectionStatusBadge.tsx (135 lines)
Status badge with context-appropriate action buttons.
- **Props:** status (connected/pending/requested/not_connected), callbacks
- **Features:** 4 status states, action buttons, loading indicator

## Barrel Export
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

## Usage Snippets

### ConnectionsList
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

### AddConnectionButton
```typescript
<AddConnectionButton
  onConnect={async (msg) => {
    await api.sendConnectionRequest({ message: msg });
  }}
  onSuccess={() => toast.success('Request sent!')}
/>
```

### EndorsementBadge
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

### StudentSearchBar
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

### StudentResultsGrid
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

### ConnectionStatusBadge
```typescript
<ConnectionStatusBadge
  status="not_connected"
  onConnect={async () => {
    await api.sendConnectionRequest();
  }}
  onCancel={async () => {
    await api.cancelRequest();
  }}
  onAccept={async () => {
    await api.acceptConnection();
  }}
  onRemove={async () => {
    await api.removeConnection();
  }}
/>
```

## Common Props Patterns

**Loading States**
- `isLoading`: Shows skeleton loaders
- Button states disabled during async operations
- Loading indicator text ("Sending...", "Processing...")

**Error Handling**
- `error` prop displays error message
- Try-catch wraps async operations
- Toast notifications for user feedback

**Callbacks**
- All async operations use `Promise<void>`
- Callbacks wrapped in `useCallback` for optimization
- Error handling delegated to component or parent

## Styling
- **CSS Framework:** Tailwind CSS v4
- **Icons:** lucide-react
- **Color Palette:**
  - Blue: Primary actions, connections
  - Green: Success, accept
  - Red: Danger, reject, remove
  - Yellow: Pending states
  - Gray: Neutral states

## Performance Optimizations
- `React.memo` on all components
- `useMemo` for filtered lists
- `useCallback` for event handlers
- Debouncing on search input (300ms default)
- Memoized sub-components

## Accessibility Features
- Semantic HTML
- Hover and focus states
- Disabled button styling
- ARIA-friendly loading states
- Keyboard navigation support

## TypeScript Interfaces
All interfaces exported from components for external use:
- `Connection` from ConnectionsList
- `Endorser` from EndorsementBadge
- `StudentProfile` from StudentResultsGrid
- `ConnectionStatus` type from ConnectionStatusBadge

## Toast Notifications (AddConnectionButton)
- Success: Green background, CheckCircle icon
- Error: Red background, AlertCircle icon
- Auto-dismiss: 3 seconds
- Position: Fixed bottom-right

## Pagination Details
- **ConnectionsList:** Configurable itemsPerPage
- **StudentResultsGrid:** Smart page number display (1-5 buttons)
- Both support disabled prev/next buttons at boundaries

## Filter Types (StudentSearchBar)
1. **Academic Standing:** First Class, Second Class Upper/Lower, Pass
2. **Programme:** CS, IT, Software Engineering, Data Science
3. **Skills:** Suggested pills, removable chips

## Status States (ConnectionStatusBadge)
1. `connected` - Green, CheckCircle, Remove button
2. `pending` - Yellow, Clock, Accept/Decline buttons
3. `requested` - Blue, Clock, Cancel button
4. `not_connected` - Gray, UserPlus, Connect button

## Debouncing Details
- Default: 300ms delay
- Customizable via props
- Prevents excessive API calls
- Clears timer on unmount

---

**Last Updated:** December 2024
**React Version:** 19+
**Next.js Version:** 16+
**TypeScript:** 5+
