# Phase 1 React Components - Networking & Student Discovery

## Overview
This document describes 6 production-ready React components for networking and student discovery functionality.

## Components Summary

### 1. ConnectionsList.tsx (186 lines)
**Purpose:** Display a paginated list of connections with management options.

**Features:**
- Paginated connection cards with configurable items per page
- Search/filter within connections by name or headline
- Shows name, headline, and mutual connections count
- Status-aware actions:
  - **Pending:** Accept/Reject buttons
  - **Connected:** Remove button
- View profile link on card click
- Loading skeleton states
- Error handling and display

**Props:**
```typescript
interface ConnectionsListProps {
  connections?: Connection[];
  isLoading?: boolean;
  error?: string;
  onAccept?: (connectionId: string) => Promise<void>;
  onReject?: (connectionId: string) => Promise<void>;
  onRemove?: (connectionId: string) => Promise<void>;
  onViewProfile?: (connectionId: string) => void;
  itemsPerPage?: number;
}

interface Connection {
  id: string;
  name: string;
  headline: string;
  avatar?: string;
  mutualConnections: number;
  status: 'connected' | 'pending' | 'requested';
}
```

**Key Behaviors:**
- Real-time search with memo optimization
- Loading state shown per action button
- Pagination updates search results correctly
- Hover effects on cards with profile navigation

---

### 2. AddConnectionButton.tsx (123 lines)
**Purpose:** Trigger a modal to send connection requests with optional messages.

**Features:**
- Modal trigger button with Plus icon
- Optional message textarea (300 char limit)
- Toast notifications for success/error
- Loading state during submission
- Validation: prevents empty messages
- Duplicate connection prevention support
- Auto-dismiss toasts after 3 seconds

**Props:**
```typescript
interface AddConnectionButtonProps {
  onConnect?: (message?: string) => Promise<void>;
  isLoading?: boolean;
  onSuccess?: () => void;
  onError?: (error: string) => void;
  preventDuplicates?: boolean;
  existingConnectionIds?: string[];
}
```

**Key Behaviors:**
- Modal state management (open/close)
- Character count display
- Toast auto-cleanup
- Disabled state during loading
- Keyboard-accessible modal

---

### 3. EndorsementBadge.tsx (91 lines)
**Purpose:** Display skill endorsements with top endorsers on hover.

**Features:**
- Skill name with endorsement count badge
- Hover tooltip showing top 3 endorsers
- "+N more" indicator for additional endorsers
- Endorse button (self-endorsement prevention)
- Loading state during endorsement
- Prevents endorsing own skills

**Props:**
```typescript
interface EndorsementBadgeProps {
  skillName: string;
  endorsementCount?: number;
  endorsers?: Endorser[];
  currentUserId?: string;
  onEndorse?: () => Promise<void>;
  isEndorsed?: boolean;
  isLoading?: boolean;
}

interface Endorser {
  id: string;
  name: string;
  avatar?: string;
}
```

**Key Behaviors:**
- Tooltip appears on hover
- Endorse count updates optimistically
- Disabled endorse button once endorsed
- Self-endorsement check prevents redundancy

---

### 4. StudentSearchBar.tsx (167 lines)
**Purpose:** Search students with debounced input and filter options.

**Features:**
- Real-time search input with debouncing (300ms default)
- Three filter types:
  - **Academic Standing:** First Class, Second Class Upper/Lower, Pass
  - **Programme:** Computer Science, IT, Software Engineering, Data Science
  - **Skills:** Suggested skill pills (Python, React, Web Design, etc.)
- Collapsible filter panel
- Selected skills display with individual remove buttons
- Clear all filters option
- Suggested/popular skills available

**Props:**
```typescript
interface StudentSearchBarProps {
  onSearch?: (query: string, filters: SearchFilters) => Promise<void>;
  isLoading?: boolean;
  suggestedSkills?: string[];
  debounceDelay?: number;
}

interface SearchFilters {
  skills: string[];
  academicStanding: string;
  programme: string;
}
```

**Key Behaviors:**
- Debouncing prevents excessive API calls
- Filter toggles with visual feedback
- Selected skills pill display
- Autoclear on filter changes
- Responsive filter UI

---

### 5. StudentResultsGrid.tsx (174 lines)
**Purpose:** Display student search results as a responsive grid with pagination.

**Features:**
- Responsive grid layout (1 col mobile, 2 col tablet, 3 col desktop)
- Student profile cards with:
  - Name and headline
  - Programme and academic standing badges
  - Top 3 skills with "+N more" indicator
  - Click to view profile
- Pagination controls with page numbers
- Results count display
- Empty state with helpful message
- Loading skeleton states
- Error state display

**Props:**
```typescript
interface StudentResultsGridProps {
  results?: StudentProfile[];
  isLoading?: boolean;
  error?: string;
  totalResults?: number;
  currentPage?: number;
  itemsPerPage?: number;
  onPageChange?: (page: number) => void;
  onSelectStudent?: (studentId: string) => void;
}

interface StudentProfile {
  id: string;
  name: string;
  headline: string;
  programme: string;
  academicStanding: string;
  skills: string[];
  avatar?: string;
  bio?: string;
}
```

**Key Behaviors:**
- Smart pagination (shows 1-5 page buttons)
- Loading skeleton matches card count
- Empty state centered and clear
- Error state with icon and message
- Click-through to detailed profile

---

### 6. ConnectionStatusBadge.tsx (135 lines)
**Purpose:** Display connection status with context-appropriate action buttons.

**Features:**
- Four status states with unique styling:
  - **Connected:** Green with CheckCircle icon, remove button
  - **Pending:** Yellow with Clock icon, accept/decline buttons
  - **Requested:** Blue with Clock icon, cancel button
  - **Not Connected:** Gray with UserPlus icon, connect button
- Animated state transitions
- Loading indicator during actions
- Different styling for each status
- Proper action callbacks per status

**Props:**
```typescript
type ConnectionStatus = 'connected' | 'pending' | 'requested' | 'not_connected';

interface ConnectionStatusBadgeProps {
  status?: ConnectionStatus;
  onConnect?: () => Promise<void>;
  onCancel?: () => Promise<void>;
  onAccept?: () => Promise<void>;
  onRemove?: () => Promise<void>;
  isLoading?: boolean;
  userId?: string;
}
```

**Key Behaviors:**
- Status-specific button rendering
- One action in progress at a time
- "Processing..." indicator during async operations
- Smooth color transitions
- Error handling in callbacks

---

## Production Features (All Components)

✅ **TypeScript** - Full type safety with proper interfaces
✅ **Error Handling** - Try-catch with user feedback
✅ **Loading States** - Loading skeletons and button states
✅ **Debouncing** - Search input optimization
✅ **React.memo** - Prevents unnecessary re-renders
✅ **Accessibility** - Semantic HTML, hover states, disabled states
✅ **Responsive** - Mobile, tablet, desktop layouts
✅ **Performance** - Optimized re-renders and memoization
✅ **User Feedback** - Toast notifications and state indicators
✅ **Tailwind CSS** - Consistent styling throughout

---

## Usage Example

```typescript
// In a networking page
'use client';
import { 
  ConnectionsList, 
  AddConnectionButton, 
  StudentSearchBar,
  StudentResultsGrid,
  ConnectionStatusBadge 
} from '@/app/components';

export default function NetworkingPage() {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [searchResults, setSearchResults] = useState<StudentProfile[]>([]);
  
  const handleSearch = async (query, filters) => {
    // Call API with query and filters
  };

  const handleAcceptConnection = async (connectionId) => {
    // Call API to accept connection
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">My Network</h1>
        <AddConnectionButton onConnect={sendConnectionRequest} />
      </div>

      <ConnectionsList 
        connections={connections}
        onAccept={handleAcceptConnection}
        isLoading={loading}
      />

      <div>
        <h2 className="text-2xl font-bold mb-4">Find Students</h2>
        <StudentSearchBar onSearch={handleSearch} />
        <StudentResultsGrid 
          results={searchResults}
          totalResults={100}
          onSelectStudent={viewProfile}
        />
      </div>
    </div>
  );
}
```

---

## Import Methods

### Individual Imports
```typescript
import ConnectionsList from '@/app/components/ConnectionsList';
import AddConnectionButton from '@/app/components/AddConnectionButton';
```

### Barrel Export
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

---

## Component Integration Guide

1. **Networking Page Flow:**
   - Search bar → Results grid → Connection status badge
   - User clicks connect → Add connection modal → Toast feedback

2. **Profile View:**
   - Show connection status badge
   - Display endorsements with EndorsementBadge
   - List skills with endorse buttons

3. **Connection Management:**
   - ConnectionsList shows all connections
   - Pending requests with accept/reject
   - Remove established connections

---

## Browser Support
- Modern browsers with ES2020 support
- React 19+
- Next.js 16+
- Tailwind CSS 4+

---

## Notes
- All components use 'use client' directive for client-side rendering
- Debounce delay customizable (default 300ms)
- Pagination configurable per component
- Error messages pass through from API layer
- Loading states prevent multiple submissions
