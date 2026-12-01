# Phase 2 Testing Framework
## Comprehensive Testing Guide for All Features

---

## 🧪 Testing Strategy

### Test Types
1. **Unit Tests** - Individual components, functions
2. **Integration Tests** - API endpoints, database
3. **E2E Tests** - Full user flows
4. **Performance Tests** - Load, speed, optimization
5. **Security Tests** - Auth, permissions, data

---

## 📋 Test Checklist by Feature

### Real-Time Messaging Tests

#### Unit Tests
```typescript
describe('Message Component', () => {
  it('should render message with sender name', () => {})
  it('should format timestamp correctly', () => {})
  it('should show read status', () => {})
  it('should handle long messages', () => {})
  it('should render attachments', () => {})
})

describe('ChatWindow Component', () => {
  it('should load chat history', () => {})
  it('should send new message', () => {})
  it('should show typing indicator', () => {})
  it('should mark messages as read', () => {})
  it('should scroll to latest message', () => {})
})
```

#### API Tests
```bash
# Message endpoints
POST /api/messages/send
  ✓ Sends message successfully
  ✓ Validates recipient exists
  ✓ Rejects empty messages
  ✓ Saves to database
  ✓ Emits socket event

GET /api/messages/list
  ✓ Returns paginated messages
  ✓ Filters by conversation
  ✓ Sorts by date
  ✓ Marks as read on fetch

GET /api/messages/:id
  ✓ Returns single message
  ✓ Updates read timestamp
  ✓ Authorizes access

DELETE /api/messages/:id
  ✓ Deletes message
  ✓ Authorizes only owner
  ✓ Updates notification
```

#### Socket.io Tests
```typescript
describe('Message Socket Events', () => {
  it('should receive message:received event', () => {})
  it('should handle typing:start indicator', () => {})
  it('should handle typing:stop indicator', () => {})
  it('should track user:online status', () => {})
  it('should track user:offline status', () => {})
  it('should reconnect on disconnect', () => {})
})
```

### Notifications Tests

#### Unit Tests
```typescript
describe('NotificationItem', () => {
  it('should display notification type icon', () => {})
  it('should show notification timestamp', () => {})
  it('should mark as read on click', () => {})
  it('should format different notification types', () => {})
  it('should show action button if applicable', () => {})
})

describe('NotificationCenter', () => {
  it('should load all notifications', () => {})
  it('should filter by type', () => {})
  it('should mark all as read', () => {})
  it('should delete notification', () => {})
  it('should show pagination', () => {})
})
```

#### API Tests
```bash
GET /api/notifications
  ✓ Returns user notifications
  ✓ Paginates results
  ✓ Filters by type
  ✓ Sorts by date

POST /api/notifications/:id/read
  ✓ Marks as read
  ✓ Updates timestamp
  ✓ Authorizes access

DELETE /api/notifications/:id
  ✓ Deletes notification
  ✓ Authorizes user
  ✓ Returns success
```

### Internship System Tests

#### Unit Tests
```typescript
describe('JobCard Component', () => {
  it('should display job title and company', () => {})
  it('should show stipend amount', () => {})
  it('should format deadline date', () => {})
  it('should show applicant count', () => {})
  it('should navigate to details on click', () => {})
})

describe('ApplicationTimeline', () => {
  it('should show all status stages', () => {})
  it('should highlight current status', () => {})
  it('should show timestamps for transitions', () => {})
  it('should format status messages', () => {})
})

describe('ResumeUpload', () => {
  it('should accept PDF files', () => {})
  it('should reject large files', () => {})
  it('should show upload progress', () => {})
  it('should validate file name', () => {})
})
```

#### API Tests
```bash
# Internship endpoints
POST /api/internships/create
  ✓ Creates new internship
  ✓ Validates required fields
  ✓ Saves to database
  ✓ Authorizes company only
  ✓ Generates ID

GET /api/internships
  ✓ Returns paginated list
  ✓ Filters by company
  ✓ Filters by status
  ✓ Sorts by deadline
  ✓ Searches by title

GET /api/internships/:id
  ✓ Returns job details
  ✓ Includes company info
  ✓ Shows applicant count
  ✓ Shows application status if applied

POST /api/applications/apply
  ✓ Creates application
  ✓ Validates student exists
  ✓ Prevents duplicate applications
  ✓ Saves resume
  ✓ Sends confirmation email

GET /api/applications/status
  ✓ Returns applications list
  ✓ Filters by status
  ✓ Shows timeline
  ✓ Shows job details

POST /api/applications/:id/update-status
  ✓ Updates application status
  ✓ Authorizes company
  ✓ Updates timeline
  ✓ Sends notification
  ✓ Logs change
```

### Admin System Tests

#### Authorization Tests
```typescript
describe('Admin Route Protection', () => {
  it('should deny access without authentication', () => {})
  it('should deny access to non-admin users', () => {})
  it('should allow access to admin users', () => {})
  it('should check role in middleware', () => {})
})

describe('Admin Action Logging', () => {
  it('should log user bans', () => {})
  it('should log profile deletions', () => {})
  it('should log report actions', () => {})
  it('should include timestamp and IP', () => {})
})
```

#### API Tests
```bash
# Admin endpoints
GET /api/admin/stats
  ✓ Returns dashboard metrics
  ✓ Authorizes admin only
  ✓ Includes user count
  ✓ Includes revenue metrics
  ✓ Shows system health

GET /api/admin/users
  ✓ Returns paginated users
  ✓ Filters by role
  ✓ Filters by status
  ✓ Authorizes admin

POST /api/admin/users/:id/ban
  ✓ Bans user
  ✓ Logs action
  ✓ Sends notification
  ✓ Authorizes admin

GET /api/admin/reports
  ✓ Returns moderation queue
  ✓ Filters by status
  ✓ Sorts by priority
  ✓ Shows reporter info

POST /api/admin/reports/:id/action
  ✓ Takes action on report
  ✓ Updates status
  ✓ Logs action
  ✓ Sends notifications
```

---

## 🔄 Integration Test Scenarios

### User Flow: Send Message
```gherkin
Feature: Send Direct Message
  Scenario: Student sends message to another student
    Given user is logged in
    And user navigates to messages
    And user selects a conversation or starts new
    When user types message
    And user clicks send
    Then message appears in conversation
    And recipient receives notification
    And Socket.io event emitted
    And Message saved in database
```

### User Flow: Apply for Internship
```gherkin
Feature: Apply for Internship
  Scenario: Student applies to internship position
    Given student is logged in
    And student navigates to job listing
    And student views job details
    When student clicks apply
    And student uploads resume
    And student submits application
    Then application shows in tracking
    And recruiter receives notification
    And status becomes "applied"
    And email sent to student
    And email sent to recruiter
```

### User Flow: Admin Moderation
```gherkin
Feature: Moderate Content
  Scenario: Admin reviews and acts on report
    Given admin is logged in
    And admin navigates to moderation
    And admin views report details
    When admin selects action (ban/warn/delete)
    Then action is logged
    And user is notified
    And content is removed/hidden
    And audit log updated
```

---

## 📊 Performance Tests

### Page Load Times
```
Target: < 2 seconds
- /messages - should load < 1.5s
- /internships - should load < 2s
- /admin - should load < 2s
- /notifications - should load < 1s
```

### API Response Times
```
Target: < 500ms
- GET /api/messages/list - < 300ms
- POST /api/messages/send - < 400ms
- GET /api/internships - < 300ms
- GET /api/admin/stats - < 500ms
```

### Database Queries
```
Target: < 100ms per query
- Fetch message list - < 50ms
- Get internship details - < 50ms
- Get user notifications - < 50ms
- Get admin stats - < 100ms
```

### Load Testing
```
Scenario: 1000 concurrent users
- System should handle 1000 connections
- Messages should deliver < 1 second
- API should not error
- Database should stay responsive
```

---

## 🔐 Security Tests

### Authentication
```typescript
describe('Authentication', () => {
  it('should require login for protected routes', () => {})
  it('should validate session tokens', () => {})
  it('should expire inactive sessions', () => {})
  it('should hash passwords securely', () => {})
})
```

### Authorization
```typescript
describe('Authorization', () => {
  it('should prevent users from accessing others messages', () => {})
  it('should prevent non-admin access to admin routes', () => {})
  it('should check role before action', () => {})
  it('should log unauthorized attempts', () => {})
})
```

### Input Validation
```typescript
describe('Input Validation', () => {
  it('should reject SQL injection attempts', () => {})
  it('should sanitize HTML in messages', () => {})
  it('should validate file types', () => {})
  it('should enforce size limits', () => {})
})
```

---

## 🚀 Test Execution

### Before Commit
```bash
npm run test:unit        # Run unit tests
npm run test:integration # Run integration tests
npm run lint             # Run linter
npm run type-check       # Check TypeScript
npm run build            # Production build
```

### Before Deployment
```bash
npm run test:e2e         # Run E2E tests
npm run test:perf        # Performance tests
npm run test:security    # Security tests
npm run test:coverage    # Coverage report (target: >80%)
```

### Continuous Integration
```
GitHub Actions runs:
1. Unit tests
2. Integration tests
3. Linting
4. TypeScript check
5. Build verification
On: Every push to main
```

---

## 📈 Test Coverage Targets

| Feature | Target Coverage |
|---------|-----------------|
| Components | >90% |
| API Endpoints | >85% |
| Utilities | >95% |
| Pages | >80% |
| Hooks | >90% |
| **Overall** | **>85%** |

---

## ✅ Sign-Off Checklist

Before declaring a feature complete:

- [ ] Unit tests pass (>90% coverage)
- [ ] Integration tests pass
- [ ] E2E tests pass
- [ ] No console errors
- [ ] TypeScript strict mode
- [ ] ESLint passing
- [ ] Performance tests pass
- [ ] Security tests pass
- [ ] Load tests pass (1000 users)
- [ ] Responsive design verified (320px-1920px)
- [ ] Accessibility checked
- [ ] Documentation complete
- [ ] Code reviewed and approved
- [ ] Merged to main
- [ ] Production build passing

---

## 🐛 Debugging Tips

### Check Message Not Sending
```typescript
1. Verify user authentication
2. Check WebSocket connection
3. Verify recipient exists
4. Check database insert
5. Verify Socket event emitted
6. Check browser console
7. Check server logs
```

### Check Notification Not Appearing
```typescript
1. Verify notification created
2. Check user preferences
3. Verify WebSocket connected
4. Check notification format
5. Test with /api/seed data
6. Check browser notifications permission
7. Check localStorage
```

### Check Internship Not Posting
```typescript
1. Verify company authenticated
2. Check required fields
3. Verify database connection
4. Check file storage
5. Verify status enum
6. Check search indexing
7. Test with Postman
```

---

## 📞 Test Support

**Testing Framework**: Jest + React Testing Library  
**E2E Testing**: Playwright (optional)  
**Load Testing**: Artillery (optional)  
**Security Testing**: OWASP ZAP (optional)  

---

**Status**: 🟢 Testing Framework Ready
**Coverage Target**: >85%
**Timeline**: Continuous during development

Ready to build robust, tested features! 🚀
