# Phase 1 API Quick Reference

## 📋 Endpoint Cheat Sheet

| Method | Endpoint | Purpose | Auth | Status |
|--------|----------|---------|------|--------|
| `GET` | `/api/profile` | Get own profile | ✅ | ✅ |
| `PUT` | `/api/profile` | Update own profile | ✅ | ✅ |
| `GET` | `/api/students/:id` | View student profile | ✅ | ✅ |
| `GET` | `/api/students/search` | Search students | ✅ | ✅ |
| `GET` | `/api/connections` | Get my connections | ✅ | ✅ |
| `POST` | `/api/connections` | Create connection | ✅ | ✅ |
| `GET` | `/api/endorsements` | Get endorsements | ✅ | ✅ |
| `POST` | `/api/endorsements` | Create endorsement | ✅ | ✅ |
| `GET` | `/api/academic` | Get academic records | ✅ | ✅ |
| `POST` | `/api/academic` | Add academic record | ✅ admin | ✅ |
| `GET` | `/api/leaderboards` | Get rankings | ✅ | ✅ |

---

## 🎯 Common Use Cases

### Profile Setup Flow
```typescript
// 1. Get existing profile
const profile = await fetch('/api/profile');

// 2. If new user, update profile
await fetch('/api/profile', {
  method: 'PUT',
  body: JSON.stringify({
    professionalProfile: {
      headline: 'Computer Science Student',
      bio: 'Passionate about AI and Web Dev',
      visibility: 'public'
    },
    skills: ['Python', 'React', 'SQL'],
    education: [{
      programme: 'B.Eng Computer Science',
      institution: 'UNZA',
      startDate: '2021-01-01',
      currentlyStudying: true
    }]
  })
});

// 3. Add experience
await fetch('/api/profile', {
  method: 'PUT',
  body: JSON.stringify({
    experience: [{
      title: 'Software Intern',
      company: 'TechCorp',
      startDate: '2023-06-01',
      endDate: '2023-08-31',
      description: 'Built web features'
    }]
  })
});
```

### Networking Flow
```typescript
// 1. Search for students
const results = await fetch('/api/students/search?q=python&limit=10');
const { profiles } = await results.json();

// 2. View student profile
const student = await fetch(`/api/students/${studentId}`);

// 3. Send connection request
await fetch('/api/connections', {
  method: 'POST',
  body: JSON.stringify({
    to: studentId,
    message: 'I see you have Python skills too!'
  })
});

// 4. View my connections
const myConnections = await fetch('/api/connections?status=accepted');
```

### Skill Endorsement Flow
```typescript
// 1. Get skills that can be endorsed on a profile
const student = await fetch(`/api/students/${studentId}`);
const { skills } = await student.json();

// 2. Endorse a skill
await fetch('/api/endorsements', {
  method: 'POST',
  body: JSON.stringify({
    to: studentId,
    skillName: 'React'
  })
});

// 3. View endorsements received
const myEndorsements = await fetch('/api/endorsements');
```

### Leaderboard Flow
```typescript
// 1. View top students by C.A
const topAcademic = await fetch('/api/leaderboards?type=cumulative_average&limit=50');

// 2. View most connected students
const topConnected = await fetch('/api/leaderboards?type=connections&limit=25');

// 3. View most endorsed students
const topEndorsed = await fetch('/api/leaderboards?type=endorsements&limit=50');

// 4. View leaderboard for specific programme
const engineerLeaders = await fetch('/api/leaderboards?type=cumulative_average&programme=Engineering');
```

---

## 🔐 Authentication Pattern

```typescript
// In all API routes:
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/authOptions';

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const studentId = session.user.studentId;
  // ... continue with logic
}
```

---

## 📊 Data Models Summary

### StudentProfessionalProfile
```typescript
{
  studentId: string;
  academicInfo: {
    cumulativeAverage: number;
    academicStanding: 'EXCELLENT' | 'GOOD' | 'SATISFACTORY' | 'AT_RISK' | 'PROBATION';
    lastUpdate?: Date;
  };
  professionalProfile: {
    headline: string;
    bio: string;
    profileImage?: string;
    visibility: 'public' | 'friends' | 'private';
    viewCount: number;
    joinedDate: Date;
  };
  skills: string[];
  experience: Array<{
    title: string;
    company: string;
    startDate: Date;
    endDate?: Date;
    description?: string;
  }>;
  education: Array<{
    programme: string;
    institution: string;
    startDate: Date;
    endDate?: Date;
    currentlyStudying?: boolean;
    graduationDate?: Date;
  }>;
  certifications: Array<{
    name: string;
    issuingOrganization: string;
    issuedDate: Date;
    expiryDate?: Date;
  }>;
  portfolio: Array<{ title: string; url: string; description?: string }>;
  recommendations: Array<{
    from: string;
    text: string;
    createdAt: Date;
  }>;
  social: {
    linkedin?: string;
    github?: string;
    twitter?: string;
    website?: string;
  };
  statistics: {
    connectionsCount: number;
    recommendationsCount: number;
    endorsementsReceived: number;
    applicationsSubmitted: number;
    internshipsCompleted: number;
    lastProfileUpdate?: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}
```

### Connection
```typescript
{
  from: string;        // studentId
  to: string;          // studentId
  message?: string;
  status: 'pending' | 'accepted' | 'blocked';
  connectionType: 'student' | 'mentor' | 'alumni';
  createdAt: Date;
  updatedAt: Date;
}
```

### Endorsement
```typescript
{
  from: string;        // endorser studentId
  to: string;          // endorsed studentId
  skillName: string;
  endorsementType: 'skill_validation' | 'work_recommendation';
  createdAt: Date;
  updatedAt: Date;
}
```

### AcademicRecord
```typescript
{
  studentId: string;
  semester: string;    // e.g. "2024_1"
  cumulativeAverage: number;
  academicStanding: 'EXCELLENT' | 'GOOD' | 'SATISFACTORY' | 'AT_RISK' | 'PROBATION';
  courses: Array<{
    code: string;
    name: string;
    grade: string;
    credits: number;
  }>;
  achievements?: string[];
  warnings?: string[];
  createdAt: Date;
  updatedAt: Date;
}
```

---

## 🛠️ Common Error Responses

```json
// 401 Unauthorized
{ "error": "Unauthorized" }

// 403 Forbidden - Private Profile
{ "error": "This profile is private" }

// 400 Bad Request - Missing Fields
{ "error": "Target student ID and skill name required" }

// 404 Not Found - Skill not in profile
{ "error": "Skill not found in target student profile" }

// 409 Conflict - Duplicate Endorsement
{ "error": "You have already endorsed this skill" }

// 409 Conflict - Duplicate Connection
{ "error": "Connection already exists" }
```

---

## 🚀 Query Examples

### Search for Python developers
```bash
curl 'http://localhost:3000/api/students/search?q=python&limit=20'
```

### Get top 10 students by C.A
```bash
curl 'http://localhost:3000/api/leaderboards?type=cumulative_average&limit=10'
```

### Search by skill filter
```bash
curl 'http://localhost:3000/api/students/search?skills=Python,React,SQL'
```

### Get excellent standing students
```bash
curl 'http://localhost:3000/api/students/search?academicStanding=EXCELLENT&limit=50'
```

### View pending connection requests
```bash
curl 'http://localhost:3000/api/connections?status=pending'
```

### Get endorsements for specific skill
```bash
curl 'http://localhost:3000/api/endorsements?to=STU001&skill=Python'
```

---

## 📈 Performance Tips

### Pagination
- Always use pagination for search results
- Default limit is 20, max is 100
- Use page numbers, not cursors

### Caching Strategy
```typescript
// Cache profile for 1 hour
fetch('/api/profile', {
  headers: { 'Cache-Control': 'max-age=3600' }
});

// Don't cache search (fresh results)
fetch('/api/students/search?q=python', {
  headers: { 'Cache-Control': 'no-cache' }
});
```

### Database Query Optimization
- Text search uses indexed fields
- Leaderboard queries are optimized with compound indexes
- Connections use compound index on (from, to)
- Always use lean() queries for read-only operations

---

## 🧪 Testing

### Test Profile Creation
```bash
curl -X PUT http://localhost:3000/api/profile \
  -H "Content-Type: application/json" \
  -d '{
    "professionalProfile": {
      "headline": "CS Student | Full Stack Developer",
      "bio": "Interested in React and Node.js",
      "visibility": "public"
    },
    "skills": ["JavaScript", "React", "Node.js", "MongoDB"]
  }'
```

### Test Connection
```bash
curl -X POST http://localhost:3000/api/connections \
  -H "Content-Type: application/json" \
  -d '{
    "to": "STU002",
    "message": "Great projects on your profile!"
  }'
```

### Test Endorsement
```bash
curl -X POST http://localhost:3000/api/endorsements \
  -H "Content-Type: application/json" \
  -d '{
    "to": "STU002",
    "skillName": "React"
  }'
```

---

## 📝 Notes

- All timestamps are ISO 8601 format (UTC)
- Student IDs are strings (e.g., "STU001")
- Visibility defaults to "public" if not specified
- C.A stands for Cumulative Average (GPA)
- Academic Standing ranges from 0.0 to 4.0 scale
- Leaderboards are pre-computed for performance
- Endorsements are one-way (A endorses B ≠ B endorses A)
- Connections are bidirectional (after acceptance)

---

## 📚 More Information

- Full API Docs: [`PHASE1_API_DOCUMENTATION.md`](./PHASE1_API_DOCUMENTATION.md)
- Database Models: [`lib/phase1-models.ts`](./lib/phase1-models.ts)
- Implementation Guide: [`IMPLEMENTATION_GUIDE_PHASE1_2.md`](./IMPLEMENTATION_GUIDE_PHASE1_2.md)
- Strategic Plan: [`CORPORATE_INTERNSHIP_PLATFORM_STRATEGY.md`](./CORPORATE_INTERNSHIP_PLATFORM_STRATEGY.md)
