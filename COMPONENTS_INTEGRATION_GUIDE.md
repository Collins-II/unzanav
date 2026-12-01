# Phase 1 Components - Quick Integration Guide

## 🎯 Components Summary

| Component | Lines | Size | Purpose |
|-----------|-------|------|---------|
| EditProfileForm | 425 | 16.9 KB | Complete profile editing form |
| EditProfileModal | 83 | 2.7 KB | Modal wrapper for profile form |
| AddConnectionModal | 241 | 9.3 KB | Add new student connections |
| SkillEndorsementModal | 187 | 7.1 KB | Endorse peer skills |
| ProfileImageUpload | 227 | 8.2 KB | Upload profile pictures |
| EducationForm | 273 | 10.3 KB | Add/edit education entries |
| ExperienceForm | 304 | 11.6 KB | Add/edit work experience |

**Total: 1,740 lines of production-ready code**

## 📦 Installation

All components are in: `app/components/`

```bash
# No additional packages needed - uses existing dependencies:
# - React 19.1.1
# - TypeScript 5+
# - Tailwind CSS 4+
# - lucide-react (icons)
```

## 🚀 Quick Start Examples

### Example 1: Use EditProfileModal in a page
```typescript
"use client";

import { useState } from "react";
import EditProfileModal from "@/app/components/EditProfileModal";

export default function ProfilePage() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleSave = async (data) => {
    const response = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error("Save failed");
  };

  return (
    <div>
      <button onClick={() => setIsModalOpen(true)}>Edit Profile</button>
      <EditProfileModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
      />
    </div>
  );
}
```

### Example 2: Use AddConnectionModal
```typescript
"use client";

import { useState } from "react";
import AddConnectionModal from "@/app/components/AddConnectionModal";

export default function ConnectionsPage() {
  const [isOpen, setIsOpen] = useState(false);

  const handleSendRequest = async (studentId, message) => {
    const response = await fetch("/api/connections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId, message }),
    });
    if (!response.ok) throw new Error("Failed to send request");
  };

  return (
    <div>
      <button onClick={() => setIsOpen(true)}>Add Connection</button>
      <AddConnectionModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onSend={handleSendRequest}
      />
    </div>
  );
}
```

### Example 3: Use ProfileImageUpload
```typescript
"use client";

import ProfileImageUpload from "@/app/components/ProfileImageUpload";

export default function ProfileImageSection() {
  const handleUpload = async (file) => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/upload/profile-image", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) throw new Error("Upload failed");
    const { imageUrl } = await response.json();
    return imageUrl;
  };

  return (
    <ProfileImageUpload
      currentImageUrl="/default-avatar.png"
      onUpload={handleUpload}
      onComplete={(imageUrl) => console.log("Image uploaded:", imageUrl)}
      maxSizeMB={5}
    />
  );
}
```

### Example 4: Use EducationForm and ExperienceForm
```typescript
"use client";

import { useState } from "react";
import EducationForm from "@/app/components/EducationForm";
import ExperienceForm from "@/app/components/ExperienceForm";

export default function AddEducationPage() {
  const [showForm, setShowForm] = useState(false);

  const handleSaveEducation = async (data) => {
    const response = await fetch("/api/education", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error("Failed to save");
  };

  return (
    <div>
      {!showForm ? (
        <button onClick={() => setShowForm(true)}>Add Education</button>
      ) : (
        <EducationForm
          mode="add"
          onSave={handleSaveEducation}
          onCancel={() => setShowForm(false)}
        />
      )}
    </div>
  );
}
```

## 🎨 Styling Customization

All components use Tailwind CSS. To customize:

### Change primary color (default: blue-600)
Search and replace in components:
```
bg-blue-600 → bg-indigo-600  (for primary buttons)
ring-blue-500 → ring-indigo-500  (for focus rings)
focus:ring-blue-500 → focus:ring-indigo-500
```

### Adjust spacing
Modify px/py values:
```
px-4 py-2 → px-6 py-3  (larger padding)
p-6 → p-8  (larger container padding)
```

### Change border radius
Modify rounded-* classes:
```
rounded-md → rounded-lg  (larger radius)
rounded-lg → rounded-2xl  (even larger)
```

## 🔌 API Integration Checklist

### Required Endpoints

- [ ] `PUT /api/profile` - Save profile changes
- [ ] `POST /api/connections` - Create connection request
- [ ] `POST /api/endorsements` - Endorse a skill
- [ ] `POST /api/upload/profile-image` - Upload profile image
- [ ] `POST /api/education` - Add education entry
- [ ] `PUT /api/education/:id` - Edit education entry
- [ ] `POST /api/experience` - Add experience entry
- [ ] `PUT /api/experience/:id` - Edit experience entry

### Request/Response Formats

```typescript
// Profile Update
PUT /api/profile
{
  headline: string;
  bio: string;
  skills: string[];
  experience: Array<{ title: string; company: string; duration: string }>;
  education: Array<{ programme: string; institution: string; year: string }>;
}

// Connection Request
POST /api/connections
{
  studentId: string;
  message?: string;
}

// Image Upload
POST /api/upload/profile-image
FormData: { file: File }
Response: { imageUrl: string }

// Education
POST /api/education
{
  programme: string;
  institution: string;
  startDate: string;
  endDate: string;
  currentlyStudying: boolean;
}
```

## ✅ Validation Rules

### EditProfileForm
- Headline: Required, max 120 chars
- Bio: Required, max 500 chars
- Skills: At least 1, non-empty items
- Experience: Optional, but if added must have title, company, duration
- Education: Optional, but if added must have programme, institution, year

### EducationForm
- Programme: Required, non-empty
- Institution: Required, non-empty
- Start Date: Required
- End Date: Required if not currently studying, must be after start date

### ExperienceForm
- Title: Required, non-empty
- Company: Required, non-empty
- Start Date: Required
- End Date: Required if not currently working, must be after start date
- Description: Max 1000 chars

### ProfileImageUpload
- Formats: JPEG, PNG, WebP, GIF
- Max Size: 5MB (configurable)

## 🎯 Accessibility Features

All components include:
- ✅ ARIA labels and descriptions
- ✅ Semantic HTML (`<form>`, `<label>`, `<button>`)
- ✅ Keyboard navigation (Tab, Escape, Enter)
- ✅ Error announcements
- ✅ Focus indicators (ring-2)
- ✅ Role attributes for modals
- ✅ Proper heading hierarchy

Test with:
```bash
# Screen reader testing
# - NVDA (Windows)
# - JAWS (Windows)
# - VoiceOver (macOS)
# - TalkBack (Android)
```

## 🔄 State Management

Each component manages its own state independently. For global state:

```typescript
// Using Context API
import { createContext } from "react";

interface ProfileContextType {
  profileData: ProfileFormData;
  updateProfile: (data: ProfileFormData) => Promise<void>;
}

export const ProfileContext = createContext<ProfileContextType | undefined>(
  undefined
);
```

Or use a state management library:
- Zustand (lightweight)
- Redux Toolkit (complex apps)
- TanStack Query (server state)

## 🧪 Testing

### Unit Testing with Vitest
```typescript
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import EditProfileForm from "@/app/components/EditProfileForm";

test("shows validation error for empty headline", async () => {
  const user = userEvent.setup();
  render(<EditProfileForm onSave={vi.fn()} />);

  const submitBtn = screen.getByRole("button", { name: /save/i });
  await user.click(submitBtn);

  expect(screen.getByText(/headline is required/i)).toBeInTheDocument();
});
```

### E2E Testing with Playwright
```typescript
import { test, expect } from "@playwright/test";

test("edit profile form submits with valid data", async ({ page }) => {
  await page.goto("/profile");
  await page.fill('input[placeholder="e.g., Software Engineer"]', "Full Stack Developer");
  await page.fill('textarea[placeholder="Tell us about yourself..."]', "Passionate dev");
  await page.click('button:has-text("Save Changes")');
  await expect(page.locator('text=Profile updated successfully')).toBeVisible();
});
```

## 🚨 Common Issues & Solutions

### Issue: Toast notifications not appearing
**Solution:** Ensure the div with position-fixed is rendered at the end of the component

### Issue: Modal not closing on Escape
**Solution:** Verify `useEffect` for keyboard handler and modal ref setup

### Issue: Form not submitting
**Solution:** Check if `onSave` prop is provided and returns a Promise

### Issue: Images not uploading
**Solution:** Verify FormData creation and Content-Type header

### Issue: Date validation failing
**Solution:** Ensure date format is YYYY-MM-DD (HTML date input format)

## 📚 Component Dependencies

```
app/components/
├── EditProfileForm.tsx
│   └── Requires: useState, useCallback, lucide-react icons
├── EditProfileModal.tsx
│   ├── Requires: useEffect, useRef, EditProfileForm
│   └── Depends: EditProfileForm.tsx
├── AddConnectionModal.tsx
│   └── Requires: useState, useCallback, lucide-react icons
├── SkillEndorsementModal.tsx
│   └── Requires: useState, useCallback, lucide-react icons
├── ProfileImageUpload.tsx
│   └── Requires: useState, useRef, useCallback, lucide-react icons
├── EducationForm.tsx
│   └── Requires: useState, useCallback, lucide-react icons
└── ExperienceForm.tsx
    └── Requires: useState, useCallback, lucide-react icons
```

## 🎓 Learning Resources

- [React Hooks](https://react.dev/reference/react)
- [TypeScript React](https://www.typescriptlang.org/docs/handbook/react.html)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Web Accessibility](https://www.w3.org/WAI/fundamentals/)
- [Next.js Forms](https://nextjs.org/docs/app/building-your-application/data-fetching/forms-and-mutations)

## 📞 Support

For issues or questions:
1. Check the component's prop types in the TypeScript definition
2. Review the error messages in toast notifications
3. Check browser console for detailed error logs
4. Test API endpoints separately with curl/Postman
5. Verify JSON formatting in request bodies

---

**Last Updated:** December 2024
**Version:** 1.0.0
**Status:** Production Ready ✅
