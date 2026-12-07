"use client";

import { useState, useCallback } from "react";
import { X, Plus, Loader2, AlertCircle, CheckCircle } from "lucide-react";

interface ProfileFormData {
  headline: string;
  bio: string;
  skills: string[];
  experience: Array<{ title: string; company: string; duration: string }>;
  education: Array<{ programme: string; institution: string; year: string }>;
}

interface ValidationErrors {
  [key: string]: string;
}

interface Toast {
  id: string;
  type: "success" | "error";
  message: string;
}

interface EditProfileFormProps {
  initialData?: ProfileFormData;
  onSave?: (data: ProfileFormData) => Promise<void>;
  onCancel?: () => void;
}

const validateEmail = (email: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const validateForm = (data: ProfileFormData): ValidationErrors => {
  const errors: ValidationErrors = {};

  if (!data.headline.trim()) errors.headline = "Headline is required";
  if (data.headline.length > 120) errors.headline = "Headline must be 120 characters or less";

  if (!data.bio.trim()) errors.bio = "Bio is required";
  if (data.bio.length > 500) errors.bio = "Bio must be 500 characters or less";

  if (data.skills.length === 0) errors.skills = "Add at least one skill";
  if (data.skills.some((s) => !s.trim())) errors.skills = "Skills cannot be empty";

  if (data.experience.length > 0) {
    data.experience.forEach((exp, idx) => {
      if (!exp.title.trim()) errors[`experience-${idx}-title`] = "Title is required";
      if (!exp.company.trim()) errors[`experience-${idx}-company`] = "Company is required";
      if (!exp.duration.trim()) errors[`experience-${idx}-duration`] = "Duration is required";
    });
  }

  if (data.education.length > 0) {
    data.education.forEach((edu, idx) => {
      if (!edu.programme.trim()) errors[`education-${idx}-programme`] = "Programme is required";
      if (!edu.institution.trim()) errors[`education-${idx}-institution`] = "Institution is required";
      if (!edu.year.trim()) errors[`education-${idx}-year`] = "Year is required";
    });
  }

  return errors;
};

export default function EditProfileForm({
  initialData = {
    headline: "",
    bio: "",
    skills: [],
    experience: [],
    education: [],
  },
  onSave,
  onCancel,
}: EditProfileFormProps) {
  const [formData, setFormData] = useState<ProfileFormData>(initialData);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [loading, setLoading] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((type: "success" | "error", message: string) => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const handleInputChange = (field: keyof Omit<ProfileFormData, "skills" | "experience" | "education">) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const addSkill = () => {
    setFormData((prev) => ({ ...prev, skills: [...prev.skills, ""] }));
  };

  const removeSkill = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.filter((_, i) => i !== index),
    }));
  };

  const updateSkill = (index: number, value: string) => {
    setFormData((prev) => {
      const newSkills = [...prev.skills];
      newSkills[index] = value;
      return { ...prev, skills: newSkills };
    });
  };

  const addExperience = () => {
    setFormData((prev) => ({
      ...prev,
      experience: [...prev.experience, { title: "", company: "", duration: "" }],
    }));
  };

  const removeExperience = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      experience: prev.experience.filter((_, i) => i !== index),
    }));
  };

  const updateExperience = (index: number, field: keyof (typeof formData.experience)[0], value: string) => {
    setFormData((prev) => {
      const newExperience = [...prev.experience];
      newExperience[index] = { ...newExperience[index], [field]: value };
      return { ...prev, experience: newExperience };
    });
  };

  const addEducation = () => {
    setFormData((prev) => ({
      ...prev,
      education: [...prev.education, { programme: "", institution: "", year: "" }],
    }));
  };

  const removeEducation = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== index),
    }));
  };

  const updateEducation = (index: number, field: keyof (typeof formData.education)[0], value: string) => {
    setFormData((prev) => {
      const newEducation = [...prev.education];
      newEducation[index] = { ...newEducation[index], [field]: value };
      return { ...prev, education: newEducation };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateForm(formData);

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      addToast("error", "Please fix the errors in the form");
      return;
    }

    setLoading(true);
    try {
      if (onSave) {
        await onSave(formData);
      }
      addToast("success", "Profile updated successfully");
      setTimeout(() => onCancel?.(), 500);
    } catch (err) {
      addToast("error", err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl rounded-lg bg-white p-6 shadow-lg">
      <form onSubmit={handleSave} className="space-y-6">
        {/* Headline Section */}
        <div>
          <label htmlFor="headline" className="block text-sm font-semibold text-slate-900">
            Headline
          </label>
          <input
            id="headline"
            type="text"
            value={formData.headline}
            onChange={handleInputChange("headline")}
            placeholder="e.g., Software Engineer | Python Developer"
            maxLength={120}
            disabled={loading}
            className={`mt-2 w-full rounded-md border px-4 py-2 text-sm transition ${
              errors.headline ? "border-red-500" : "border-slate-300"
            } focus:outline-none focus:ring-2 focus:ring-emerald-500`}
            aria-invalid={!!errors.headline}
            aria-describedby={errors.headline ? "headline-error" : undefined}
          />
          {errors.headline && (
            <p id="headline-error" className="mt-1 flex items-center gap-1 text-sm text-red-600">
              <AlertCircle className="h-4 w-4" /> {errors.headline}
            </p>
          )}
          <p className="mt-1 text-xs text-slate-500">{formData.headline.length}/120 characters</p>
        </div>

        {/* Bio Section */}
        <div>
          <label htmlFor="bio" className="block text-sm font-semibold text-slate-900">
            Bio
          </label>
          <textarea
            id="bio"
            value={formData.bio}
            onChange={handleInputChange("bio")}
            placeholder="Tell us about yourself..."
            maxLength={500}
            rows={4}
            disabled={loading}
            className={`mt-2 w-full rounded-md border px-4 py-2 text-sm transition ${
              errors.bio ? "border-red-500" : "border-slate-300"
            } focus:outline-none focus:ring-2 focus:ring-emerald-500`}
            aria-invalid={!!errors.bio}
            aria-describedby={errors.bio ? "bio-error" : undefined}
          />
          {errors.bio && (
            <p id="bio-error" className="mt-1 flex items-center gap-1 text-sm text-red-600">
              <AlertCircle className="h-4 w-4" /> {errors.bio}
            </p>
          )}
          <p className="mt-1 text-xs text-slate-500">{formData.bio.length}/500 characters</p>
        </div>

        {/* Skills Section */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <label className="block text-sm font-semibold text-slate-900">Skills</label>
            <button
              type="button"
              onClick={addSkill}
              disabled={loading}
              className="inline-flex items-center gap-1 rounded bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700 hover:bg-emerald-100"
              aria-label="Add new skill"
            >
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
          {errors.skills && (
            <p className="mb-2 flex items-center gap-1 text-sm text-red-600">
              <AlertCircle className="h-4 w-4" /> {errors.skills}
            </p>
          )}
          <div className="space-y-2">
            {formData.skills.map((skill, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  type="text"
                  value={skill}
                  onChange={(e) => updateSkill(idx, e.target.value)}
                  placeholder="e.g., React, Python, UI Design"
                  disabled={loading}
                  className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  aria-label={`Skill ${idx + 1}`}
                />
                <button
                  type="button"
                  onClick={() => removeSkill(idx)}
                  disabled={loading}
                  className="rounded bg-red-50 p-2 text-red-700 hover:bg-red-100"
                  aria-label={`Remove skill ${idx + 1}`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Experience Section */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <label className="block text-sm font-semibold text-slate-900">Experience</label>
            <button
              type="button"
              onClick={addExperience}
              disabled={loading}
              className="inline-flex items-center gap-1 rounded bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700 hover:bg-emerald-100"
              aria-label="Add new work experience"
            >
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
          <div className="space-y-3">
            {formData.experience.map((exp, idx) => (
              <div key={idx} className="rounded-md border border-slate-200 p-4">
                <div className="mb-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeExperience(idx)}
                    disabled={loading}
                    className="text-red-600 hover:text-red-700"
                    aria-label={`Remove experience entry ${idx + 1}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <input
                  type="text"
                  value={exp.title}
                  onChange={(e) => updateExperience(idx, "title", e.target.value)}
                  placeholder="Job Title"
                  disabled={loading}
                  className="mb-2 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  aria-label={`Job title ${idx + 1}`}
                />
                <input
                  type="text"
                  value={exp.company}
                  onChange={(e) => updateExperience(idx, "company", e.target.value)}
                  placeholder="Company"
                  disabled={loading}
                  className="mb-2 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  aria-label={`Company ${idx + 1}`}
                />
                <input
                  type="text"
                  value={exp.duration}
                  onChange={(e) => updateExperience(idx, "duration", e.target.value)}
                  placeholder="e.g., Jan 2023 - Present"
                  disabled={loading}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  aria-label={`Duration ${idx + 1}`}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Education Section */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <label className="block text-sm font-semibold text-slate-900">Education</label>
            <button
              type="button"
              onClick={addEducation}
              disabled={loading}
              className="inline-flex items-center gap-1 rounded bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700 hover:bg-emerald-100"
              aria-label="Add new education entry"
            >
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
          <div className="space-y-3">
            {formData.education.map((edu, idx) => (
              <div key={idx} className="rounded-md border border-slate-200 p-4">
                <div className="mb-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeEducation(idx)}
                    disabled={loading}
                    className="text-red-600 hover:text-red-700"
                    aria-label={`Remove education entry ${idx + 1}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <input
                  type="text"
                  value={edu.programme}
                  onChange={(e) => updateEducation(idx, "programme", e.target.value)}
                  placeholder="Programme (e.g., Bachelor of Science)"
                  disabled={loading}
                  className="mb-2 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  aria-label={`Programme ${idx + 1}`}
                />
                <input
                  type="text"
                  value={edu.institution}
                  onChange={(e) => updateEducation(idx, "institution", e.target.value)}
                  placeholder="Institution"
                  disabled={loading}
                  className="mb-2 w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  aria-label={`Institution ${idx + 1}`}
                />
                <input
                  type="text"
                  value={edu.year}
                  onChange={(e) => updateEducation(idx, "year", e.target.value)}
                  placeholder="e.g., 2020-2024"
                  disabled={loading}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                  aria-label={`Year ${idx + 1}`}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2 font-medium text-white transition hover:bg-emerald-700 disabled:bg-emerald-400"
            aria-label="Save profile changes"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Saving...
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4" /> Save Changes
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="flex-1 rounded-md border border-slate-300 px-4 py-2 font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            aria-label="Cancel editing"
          >
            Cancel
          </button>
        </div>
      </form>

      {/* Toast Notifications */}
      <div className="fixed bottom-4 right-4 space-y-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`flex items-center gap-2 rounded-lg px-4 py-3 text-sm font-medium text-white ${
              toast.type === "success" ? "bg-green-600" : "bg-red-600"
            }`}
            role="status"
          >
            {toast.type === "success" ? (
              <CheckCircle className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            {toast.message}
          </div>
        ))}
      </div>
    </div>
  );
}
