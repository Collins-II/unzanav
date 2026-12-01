# Phase 2 Integration Guide - For Background Agents

This document provides setup instructions for agents working on Phase 2 features.

## 🚀 Quick Start for Agents

### Your Workspace
```
Location: C:\Users\user\Desktop\A+Projects\Z++\SKUS\unzanav
Current Status: Phase 1 ✅ Complete, Phase 2 🔄 In Progress
Build Status: Compiling (run `npm run build` to verify)
Dev Server: http://localhost:3000
```

### Tech Stack (Don't Change)
- **Frontend**: Next.js 16.4.3, React 19, TypeScript 5+, Tailwind CSS 4
- **Backend**: Node.js, MongoDB, Mongoose, NextAuth.js
- **Real-Time**: Socket.io (setup started)
- **Styling**: Tailwind CSS with custom animations
- **Icons**: lucide-react

---

## 📁 Project Structure

### Key Directories
```
app/
├── api/                    # API routes
│   ├── internships/        # Internship endpoints (you'll create)
│   ├── applications/       # Application endpoints (you'll create)
│   ├── messages/          # Message endpoints (you'll create)
│   ├── notifications/     # Notification endpoints (you'll create)
│   ├── admin/             # Admin endpoints (you'll create)
│   └── [existing routes]
├── components/            # Reusable React components (25+ exist)
├── [pages]/              # Page routes
├── internships/          # Internship pages (skeleton exists)
├── messages/             # Messaging pages (you'll create)
├── notifications/        # Notification pages (you'll create)
├── admin/                # Admin pages (you'll create)
└── recruit/              # Recruiter pages (you'll create)

lib/
├── database/
│   ├── index.ts         # DB connection
│   └── models/          # Mongoose models
├── phase1-models.ts     # Existing models (StudentProfile, etc.)
├── phase2-models.ts     # New models (Message, Notification, etc.)
├── socket-io.ts         # Socket.io server config
├── response-helpers.ts  # API response utilities (new)
└── [utilities]

public/
└── [assets]
```

---

## 🔧 Working with Existing Code

### Existing Phase 1 Models
```typescript
// In lib/phase1-models.ts
- StudentProfessionalProfile
- AcademicRecord
- Connection
- Endorsement
```

### Existing Components (Use These!)
```typescript
// Already available - no need to recreate
import { StudentSearchBar } from '@/components'
import { LeaderboardTable } from '@/components'
import { AcademicStandingBadge } from '@/components'
// And 20+ more...
```

### Existing Pages
```
✅ /profile
✅ /students
✅ /students/[id]
✅ /leaderboard
✅ /academic
✅ /navigation
✅ /bookings
✅ And 10+ more...
```

---

## 📋 Naming Conventions (Follow These!)

### Files & Folders
- PascalCase for components: `MessageList.tsx`, `ChatWindow.tsx`
- kebab-case for folders: `/messages`, `/admin`, `/recruiters`
- camelCase for utilities: `responseHelpers.ts`, `emailNotifications.ts`

### Models & Types
```typescript
// Use clear, descriptive names
interface Message {
  _id: ObjectId;
  sender: ObjectId;      // Reference to User
  receiver: ObjectId;    // Reference to User
  content: string;
  createdAt: Date;
  readAt?: Date;
}

// Export both interface and Mongoose model
export interface IMessage extends Document {
  // ...
}

export const messageSchema = new Schema<IMessage>({
  // ...
});

export const Message = model<IMessage>('Message', messageSchema);
```

### API Routes
```typescript
// Consistent naming: /api/[resource]/[action]
POST   /api/messages/send
GET    /api/messages/list
GET    /api/messages/:id
DELETE /api/messages/:id/delete

POST   /api/internships/create
GET    /api/internships
GET    /api/internships/:id
POST   /api/applications/apply

GET    /api/admin/stats
GET    /api/admin/users
POST   /api/admin/users/:id/ban
```

---

## 🎯 For Agent 1: Real-Time Messaging

### Models to Create
```typescript
// lib/phase2-models.ts - Add these models

interface IMessage extends Document {
  sender: ObjectId;
  receiver: ObjectId;
  content: string;
  attachments?: string[];
  readAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

interface INotification extends Document {
  user: ObjectId;
  type: 'message' | 'connection' | 'endorsement' | 'application';
  content: string;
  link?: string;
  readAt?: Date;
  createdAt: Date;
}

interface IActivity extends Document {
  user: ObjectId;
  type: string;
  description: string;
  relatedUser?: ObjectId;
  timestamp: Date;
}
```

### Pages to Create
```
app/messages/page.tsx           # Chat list view
app/messages/[id]/page.tsx      # Chat conversation
app/notifications/page.tsx      # Notifications center
app/activity/page.tsx           # Activity feed
```

### Components to Create
```
ChatWindow.tsx                  # Main chat container
MessageList.tsx                 # List of messages
MessageInput.tsx                # Input and send
NotificationCenter.tsx          # Notifications page
NotificationItem.tsx            # Single notification
ActivityFeed.tsx                # Activity timeline
```

### Socket.io Events
```typescript
// Use existing socket-io.ts, add handlers
socket.on('message:send', handleSendMessage)
socket.on('message:received', handleMessageReceived)
socket.on('typing:start', handleTypingStart)
socket.on('typing:stop', handleTypingStop)
socket.on('user:online', handleUserOnline)
socket.on('user:offline', handleUserOffline)
socket.on('notification:new', handleNewNotification)
```

### Response Utility (Already Created)
```typescript
import { successResponse, errorResponse, paginatedResponse } from '@/lib/response-helpers'

// Use in your endpoints
export async function POST(request: NextRequest) {
  try {
    // ... logic
    return successResponse(data, 'Message sent successfully')
  } catch (error) {
    return errorResponse('Failed to send message', 500)
  }
}
```

---

## 🎯 For Agent 2: Internship Marketplace

### Models to Create
```typescript
// lib/phase2-models.ts - Add these models

interface IInternship extends Document {
  title: string;
  company: ObjectId;
  description: string;
  requirements: string[];
  benefits: string[];
  stipend: number;
  location: string;
  applicationDeadline: Date;
  startDate: Date;
  endDate: Date;
  applicants: number;
  postedBy: ObjectId;
  createdAt: Date;
  status: 'active' | 'closed' | 'cancelled';
}

interface IApplication extends Document {
  student: ObjectId;
  internship: ObjectId;
  resume: string;
  coverLetter: string;
  status: 'applied' | 'shortlisted' | 'interview' | 'offer' | 'hired' | 'rejected';
  timeline: Array<{ status: string; timestamp: Date }>;
  interviewDate?: Date;
  createdAt: Date;
}

interface ICompanyProfile extends Document {
  name: string;
  logo: string;
  website: string;
  description: string;
  location: string;
  email: string;
  phone: string;
  rating: number;
  reviews: number;
}
```

### Pages to Create
```
app/internships/page.tsx                # Job listings
app/internships/[id]/page.tsx          # Job detail + apply
app/applications/page.tsx              # Application tracking
app/companies/page.tsx                 # Company directory
app/recruit/page.tsx                   # Recruiter dashboard
```

### Components to Create
```
JobCard.tsx                            # Job listing card
JobList.tsx                            # Jobs list
JobFilters.tsx                         # Filter sidebar
JobDetails.tsx                         # Detail view
ApplyModal.tsx                         # Application form
ResumeUpload.tsx                       # File upload
ApplicationTimeline.tsx                # Status timeline
RecruiterDashboard.tsx                 # Recruiter view
CompanyCard.tsx                        # Company profile
```

### Seed Data
```typescript
// Create 50+ test jobs, 10+ companies, 20+ applications for testing
// Use existing seed data pattern from Phase 1
```

---

## 🎯 For Agent 3: Admin Dashboard

### Models to Create
```typescript
// lib/phase2-models.ts - Add these models

interface IAdminAuditLog extends Document {
  admin: ObjectId;
  action: string;
  resource: string;
  resourceId?: ObjectId;
  changes?: object;
  timestamp: Date;
  ipAddress: string;
}

interface IContentReport extends Document {
  reporter: ObjectId;
  reportedUser?: ObjectId;
  reportedContent: string;
  reason: string;
  status: 'pending' | 'reviewed' | 'resolved' | 'closed';
  resolution?: string;
  timestamp: Date;
}

interface ISystemMetrics extends Document {
  timestamp: Date;
  activeUsers: number;
  totalRequests: number;
  errorRate: number;
  avgResponseTime: number;
  databaseSize: number;
  memoryUsage: number;
}
```

### Pages to Create
```
app/admin/page.tsx                     # Dashboard
app/admin/users/page.tsx              # User management
app/admin/analytics/page.tsx          # Analytics & reports
app/admin/moderation/page.tsx         # Moderation queue
app/admin/health/page.tsx             # System health
app/admin/settings/page.tsx           # Settings
```

### Components to Create
```
DashboardStats.tsx                    # Stats cards
UserTable.tsx                         # User management table
AnalyticsChart.tsx                    # Chart components
ModerationQueue.tsx                   # Reports list
HealthMonitor.tsx                     # System health
ReportAction.tsx                      # Action buttons
```

### Authentication
```typescript
// Use existing auth pattern
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/authOptions"

// Add role check in middleware
if (session?.user?.role !== 'admin') {
  return errorResponse('Unauthorized', 401)
}
```

---

## 🔐 Security Best Practices

### For All Endpoints
```typescript
// Always check authentication
const session = await getServerSession(authOptions)
if (!session?.user?.id) {
  return errorResponse('Unauthorized', 401)
}

// Always validate input
if (!message || message.trim().length === 0) {
  return errorResponse('Invalid input', 400)
}

// Always handle errors
try {
  // ... logic
} catch (error) {
  console.error('Error:', error)
  return errorResponse('Internal server error', 500)
}
```

### For File Uploads
```typescript
// Validate file type, size
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
if (file.size > MAX_FILE_SIZE) {
  return errorResponse('File too large', 400)
}

// Scan for malware (optional but recommended)
// Upload to Cloudinary/S3, not server
```

---

## ✅ Code Quality Checklist

Before committing, verify:
- [ ] TypeScript strict mode - no `any` types
- [ ] All imports resolved correctly
- [ ] No console.log in production code
- [ ] Error handling with try-catch
- [ ] Loading states for async operations
- [ ] Mobile responsive (test at 320px)
- [ ] Tailwind classes used (no inline styles)
- [ ] Components use React.memo for optimization
- [ ] PropTypes or TypeScript interfaces
- [ ] API responses use standard format
- [ ] No hardcoded values/secrets
- [ ] Comments only for complex logic

---

## 📊 Testing

### For Components
```typescript
// Use existing test patterns
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

describe('MessageList', () => {
  it('should display messages', () => {
    render(<MessageList messages={[...]} />)
    expect(screen.getByText('Hello')).toBeInTheDocument()
  })
})
```

### For APIs
```typescript
// Use existing seed endpoints to test
// POST /api/seed - creates test data
// Then test against test data
```

---

## 🚀 When You're Done

1. **Commit to main branch**
   ```bash
   git add .
   git commit -m "Phase 2: [Feature] - [Description]"
   git push origin main
   ```

2. **Run build**
   ```bash
   npm run build
   ```

3. **Notify completion**
   - Update status document
   - List any blockers
   - Provide integration notes

---

## 🔗 Important Files Reference

- **Response helpers**: `/lib/response-helpers.ts`
- **Phase 1 models**: `/lib/phase1-models.ts`
- **Phase 2 models**: `/lib/phase2-models.ts` (you'll add to this)
- **Socket.io config**: `/lib/socket-io.ts`
- **Auth options**: `/lib/authOptions.ts`
- **Next config**: `/next.config.ts`
- **Package.json**: Check dependencies

---

## 📞 Support

If you get stuck:
1. Check existing code patterns in Phase 1
2. Review error messages carefully
3. Check TypeScript types
4. Test API endpoints with curl/Postman first
5. Check seed data for reference

---

**Status**: 🟢 Ready for Implementation
**Estimated Timeline**: Dec 1-5, 2026
**Quality Target**: Production-ready code
**Documentation**: Comprehensive and up-to-date

Good luck! Build with excellence. 🚀
