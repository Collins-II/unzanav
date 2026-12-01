# Phase 2 Integration Guide - UNZA Navigator

**Document Purpose**: Guide for integrating Phase 2 deliverables into production
**Target Audience**: Development team, QA, DevOps
**Status**: 🔄 Pre-Integration (Agents still building)

---

## 📋 Integration Overview

This guide explains how to integrate outputs from 4 parallel Phase 2 agents:
1. **UI Enhancement Agent** - New animated components
2. **Real-Time Features Agent** - WebSocket, messaging, feeds
3. **Admin Dashboard Agent** - Admin portal and analytics
4. **Advanced Features Agent** - Internship system, recommendations

---

## 🔧 Integration Steps

### Step 1: UI Enhancement Integration

#### Components to Import
```typescript
// New utility components
import { LoadingSkeletons } from '@/app/components/LoadingSkeletons';
import { AnimatedCard } from '@/app/components/AnimatedCard';
import { Toast, useToast } from '@/app/components/Toast';
import { Modal } from '@/app/components/Modal';
```

#### Updated Pages to Deploy
```
1. app/students/page.tsx (enhanced with animations)
2. app/profile/page.tsx (animated forms)
3. app/leaderboard/page.tsx (smooth transitions)
4. app/academic/page.tsx (reveal animations)
5. app/navigation/page.tsx (better interactions)
```

#### Migration Checklist
- [ ] Replace old pages with enhanced versions
- [ ] Import new animation components
- [ ] Run TypeScript check: `npm run type-check`
- [ ] Test on mobile: `npm run dev` → browser
- [ ] Verify no console errors
- [ ] Check animations on slow connection

#### Deployment Command
```bash
git add app/
git commit -m "Phase 2: Enhanced UI with animations and polish"
npm run build
npm run start
```

---

### Step 2: Real-Time Features Integration

#### Socket.io Setup
```typescript
// In lib/socket.ts (provided by agent)
import { io } from 'socket.io-client';

export const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3000');

// Connection events
socket.on('connect', () => console.log('Connected'));
socket.on('disconnect', () => console.log('Disconnected'));
```

#### New Pages to Deploy
```
1. app/messages/page.tsx (message list)
2. app/messages/[userId]/page.tsx (conversation thread)
3. app/activity/page.tsx (activity feed)
4. app/notifications/page.tsx (notification center)
```

#### Database Models Setup
```bash
# Models created by agent in lib/database/models/:
- Message.ts
- Activity.ts
- Notification.ts
- NotificationPreference.ts
```

#### Environment Variables Needed
```env
# Add to .env.local
NEXT_PUBLIC_SOCKET_URL=http://localhost:3000
SOCKET_SECRET=your_secret_key
MONGODB_URI=your_connection_string
```

#### API Endpoints to Add
```bash
# Created by agent in app/api/:
POST   /api/messages
GET    /api/messages
GET    /api/messages/[userId]
POST   /api/messages/[userId]
GET    /api/activity
POST   /api/activity
GET    /api/notifications
POST   /api/notifications
POST   /api/notifications/[id]/mark-read
DELETE /api/notifications/[id]
```

#### Socket Events to Register
```typescript
// In lib/socket-events.ts (provided by agent)
export const SocketEvents = {
  // Connection
  CONNECT: 'connect',
  DISCONNECT: 'disconnect',
  
  // Messaging
  MESSAGE_NEW: 'message:new',
  MESSAGE_READ: 'message:read',
  TYPING: 'message:typing',
  
  // Notifications
  NOTIFICATION_NEW: 'notification:new',
  NOTIFICATION_READ: 'notification:read',
  
  // Activity
  ACTIVITY_NEW: 'activity:new',
  
  // Online Status
  USER_ONLINE: 'user:online',
  USER_OFFLINE: 'user:offline',
};
```

#### Migration Checklist
- [ ] Extract Socket.io files from agent
- [ ] Add database models to lib/database/models/
- [ ] Create API endpoints
- [ ] Set environment variables
- [ ] Test Socket.io connection
- [ ] Verify real-time message delivery
- [ ] Test activity feed updates
- [ ] Check notification badges update live

#### Deployment Command
```bash
# Install Socket.io if not present
npm install socket.io socket.io-client

git add app/messages app/activity app/notifications lib/database/models lib/socket*
git commit -m "Phase 2: Real-time messaging, activity feeds, notifications"
npm run build
npm run start
```

---

### Step 3: Admin Dashboard Integration

#### New Admin Pages to Deploy
```
1. app/admin/page.tsx (dashboard overview)
2. app/admin/users/page.tsx (user management)
3. app/admin/analytics/page.tsx (analytics charts)
4. app/admin/moderation/page.tsx (report queue)
5. app/admin/health/page.tsx (system status)
6. app/admin/settings/page.tsx (configuration)
```

#### Admin Middleware Setup
```typescript
// In lib/adminMiddleware.ts (provided by agent)
import { getServerSession } from 'next-auth/next';

export async function requireAdmin(req: NextRequest) {
  const session = await getServerSession();
  
  if (!session?.user?.role === 'admin') {
    return new Response('Unauthorized', { status: 403 });
  }
  
  return session;
}
```

#### Database Models Setup
```bash
# Models created by agent in lib/database/models/:
- Role.ts
- Permission.ts
- Report.ts
- ModeratorAction.ts
- AuditLog.ts
- SystemHealth.ts
```

#### Admin API Endpoints to Add
```bash
# Created by agent in app/api/admin/:
GET    /api/admin/users
DELETE /api/admin/users/[id]
PATCH  /api/admin/users/[id]/role
GET    /api/admin/analytics
GET    /api/admin/analytics/[metric]
GET    /api/admin/reports
POST   /api/admin/reports/[id]/resolve
GET    /api/admin/health
POST   /api/admin/settings
GET    /api/admin/audit-logs
```

#### Admin Authorization Setup
```typescript
// Update your session callback in auth configuration
callbacks: {
  async session({ session, token }) {
    session.user.role = token.role; // admin, moderator, student
    session.user.permissions = token.permissions;
    return session;
  }
}
```

#### Chart/Analytics Library
```bash
# Agent will use one of these:
npm install recharts  # OR
npm install chart.js react-chartjs-2
```

#### Migration Checklist
- [ ] Extract admin pages from agent
- [ ] Add database models
- [ ] Create admin API endpoints
- [ ] Set up admin middleware
- [ ] Configure role-based access
- [ ] Add admin role to users
- [ ] Test dashboard access (admin only)
- [ ] Verify analytics data loading
- [ ] Check report queue functionality
- [ ] Test audit logging

#### Deployment Command
```bash
git add app/admin lib/adminMiddleware.ts lib/database/models/
git commit -m "Phase 2: Admin dashboard and analytics"
npm run build
npm run start
```

---

### Step 4: Advanced Features Integration

#### New Pages to Deploy
```
1. app/internships/page.tsx (listings)
2. app/internships/[id]/page.tsx (details)
3. app/my-applications/page.tsx (tracking)
4. app/recruit/page.tsx (recruiter dashboard)
5. app/companies/[id]/page.tsx (company profiles)
```

#### Database Models Setup
```bash
# Models created by agent in lib/database/models/:
- Internship.ts
- Company.ts
- Application.ts
- Recruiter.ts
- ApplicationStatusHistory.ts
- InternshipRecommendation.ts
```

#### Advanced Features API Endpoints
```bash
# Created by agent in app/api/:
GET    /api/internships (search/filter)
POST   /api/internships
GET    /api/internships/[id]
PATCH  /api/internships/[id]
DELETE /api/internships/[id]

POST   /api/applications
GET    /api/applications
GET    /api/applications/[id]
PATCH  /api/applications/[id]/status

GET    /api/companies
GET    /api/companies/[id]
POST   /api/companies

GET    /api/recommendations
GET    /api/recommendations/internships
GET    /api/recommendations/companies
```

#### File Upload Setup (Resumes)
```bash
# Install file upload library
npm install next-cloudinary  # OR configure AWS S3

# Environment variables
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_key
CLOUDINARY_API_SECRET=your_secret
```

#### Recommendation Algorithm
```typescript
// In lib/recommendations.ts (provided by agent)
export function calculateRecommendationScore(
  student: StudentProfile,
  internship: Internship
): number {
  // Score based on:
  // - Skill match (40%)
  // - Program alignment (30%)
  // - GPA requirement (20%)
  // - Experience level (10%)
}
```

#### Email Notifications Setup
```bash
# Already configured in Phase 1, verify working
npm run test:email  # Test email sending

# Update .env with:
NEXT_PUBLIC_APP_URL=https://your-domain.com
SMTP_FROM=noreply@your-domain.com
```

#### Migration Checklist
- [ ] Extract internship pages from agent
- [ ] Add database models
- [ ] Create all API endpoints
- [ ] Set up file upload (Cloudinary/S3)
- [ ] Implement recommendation algorithm
- [ ] Configure email notifications
- [ ] Test internship creation
- [ ] Test application flow
- [ ] Verify recommendations showing
- [ ] Check email notifications sent

#### Deployment Command
```bash
# Install file upload if needed
npm install next-cloudinary  # or aws-sdk

git add app/internships app/my-applications app/recruit app/companies lib/database/models/ lib/recommendations.ts
git commit -m "Phase 2: Internship system and smart recommendations"
npm run build
npm run start
```

---

## 🔀 Database Migration Order

1. **Backup current database** ✅
   ```bash
   mongodump --uri="mongodb+srv://..." --out ./backup
   ```

2. **Create new collections** (models auto-create on first write)
   ```bash
   npm run dev
   # Trigger endpoints to create collections
   ```

3. **Run initial data migration** (if needed)
   ```bash
   POST /api/admin/migrate
   ```

4. **Verify data integrity**
   ```bash
   POST /api/admin/verify
   ```

---

## ✅ Post-Integration Checklist

### Code Quality
- [ ] No TypeScript errors: `npm run type-check`
- [ ] No ESLint errors: `npm run lint`
- [ ] Production build passes: `npm run build`
- [ ] All tests passing: `npm test`

### Functionality
- [ ] All new pages load without errors
- [ ] All API endpoints responding
- [ ] Real-time features connected
- [ ] Admin dashboard accessible (admin only)
- [ ] Internship system working
- [ ] Recommendations showing
- [ ] Emails sending correctly

### Performance
- [ ] Page load times < 2s
- [ ] API response times < 500ms
- [ ] No memory leaks
- [ ] Database indexes created
- [ ] Caching working

### Security
- [ ] Admin endpoints protected
- [ ] File uploads validated
- [ ] Input sanitization working
- [ ] SQL injection attempts blocked
- [ ] XSS prevention enabled
- [ ] Rate limiting configured

### Deployment
- [ ] Environment variables set
- [ ] Database backed up
- [ ] Vercel secrets configured
- [ ] Domain/SSL ready
- [ ] Error logging configured
- [ ] Monitoring set up

---

## 🚨 Troubleshooting Integration Issues

### Socket.io Not Connecting
```bash
# Check if Socket.io server is running
# Verify NEXT_PUBLIC_SOCKET_URL is correct
# Check browser console for connection errors
# Try: npm run dev -- --port 3000
```

### Admin Pages Showing 403
```bash
# Ensure user has 'admin' role in database
# Check adminMiddleware is imported correctly
# Verify session callback updated in auth config
# Test with: db.users.updateOne({_id: ...}, {$set: {role: 'admin'}})
```

### File Upload Failing
```bash
# Verify Cloudinary/S3 credentials in .env
# Check file size limits (default 10MB)
# Ensure file type validation matches allowed formats
# Test upload endpoint: POST /api/upload
```

### Recommendation Algorithm Not Working
```bash
# Check if student GPA data loaded
# Verify internship model has required fields
# Test algorithm directly: POST /api/recommendations/test
# Check database indexes for performance
```

---

## 📊 Integration Verification Report Template

```markdown
## Phase 2 Integration Verification - [DATE]

### UI Enhancement
- [ ] All animated components working
- [ ] No console errors
- [ ] Mobile responsive
- [ ] Load times acceptable
- Status: ✅ / ⚠️ / ❌

### Real-Time Features
- [ ] Socket.io connected
- [ ] Messages sending/receiving
- [ ] Activity feed updating
- [ ] Notifications working
- Status: ✅ / ⚠️ / ❌

### Admin Dashboard
- [ ] Admin can access /admin
- [ ] User management working
- [ ] Analytics displaying
- [ ] Reports visible
- Status: ✅ / ⚠️ / ❌

### Advanced Features
- [ ] Internship listings showing
- [ ] Applications accepted
- [ ] File uploads working
- [ ] Recommendations showing
- Status: ✅ / ⚠️ / ❌

### Overall Status: [READY / NEEDS WORK / BLOCKED]
```

---

## 📞 Support During Integration

**During Integration Issues**:
1. Check this guide for step-by-step instructions
2. Review troubleshooting section above
3. Contact respective agent team if blocker found
4. Check git commit messages for what was added
5. Run `npm run build` to identify any issues

**Agent Teams**:
- UI Enhancement: 72768126-cc2e-4495-8374-10515169e32d
- Real-Time: a5fa8c6e-6d88-4b5c-8016-27252a181e2b
- Admin: 6adb5dd6-4ea7-41e5-8b38-d372d5705917
- Advanced: d1be6773-4b0f-4d34-a2e4-e036da925dde

---

## 🎯 Final Steps

1. **Verify all 4 agents completed work**
2. **Follow integration steps in order** (don't skip steps)
3. **Run full test suite**: `npm test`
4. **Build for production**: `npm run build`
5. **Deploy to staging**: `npm run deploy:staging`
6. **Run QA tests in staging**
7. **Deploy to production**: `npm run deploy:production`
8. **Monitor error logs for 24 hours**

---

*Integration Guide Created*: December 1, 2024
*Last Updated*: December 1, 2024
*Status*: Ready for use once agents complete
