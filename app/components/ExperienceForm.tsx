"use client";

import { useState, useCallback } from "react";
import { Loader2, AlertCircle, CheckCircle } from "lucide-react";

interface ExperienceFormData {
  title: string;
  company: string;
  startDate: string;
  endDate: string;
  currentlyWorking: boolean;
  description: string;
}

interface ExperienceFormProps {
  initialData?: ExperienceFormData;
  onSave?: (data: ExperienceFormData) => Promise<void>;
  onCancel?: () => void;
  mode?: "add" | "edit";
}

interface ValidationErrors {
  [key: string]: string;
}

interface Toast {
  id: string;
  type: "success" | "error";
  message: string;
}

const validateForm = (data: ExperienceFormData): ValidationErrors => {
  const errors: ValidationErrors = {};

  if (!data.title.trim()) errors.title = "Job title is required";
  if (!data.company.trim()) errors.company = "Company name is required";
  if (!data.startDate) errors.startDate = "Start date is required";

  if (!data.currentlyWorking && !data.endDate) {
    errors.endDate = "End date is required if not currently working";
  }

  if (data.startDate && data.endDate && !data.currentlyWorking) {
    if (new Date(data.startDate) > new Date(data.endDate)) {
      errors.endDate = "End date must be after start date";
    }
  }

  if (data.description.length > 1000) {
    errors.description = "Description must be 1000 characters or less";
  }

  return errors;
};

export default function ExperienceForm({
  initialData = {
    title: "",
    company: "",
    startDate: "",
    endDate: "",
    currentlyWorking: false,
    description: "",
  },
  onSave,
  onCancel,
  mode = "add",
}: ExperienceFormProps) {
  const [formData, setFormData] = useState<ExperienceFormData>(initialData);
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

  const handleInputChange = (field: keyof Omit<ExperienceFormData, "currentlyWorking">) => (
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

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, currentlyWorking: e.target.checked }));
    if (errors.endDate) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors.endDate;
        return newErrors;
      });
    }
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
      addToast("success", `Experience ${mode === "add" ? "added" : "updated"} successfully`);
      setTimeout(() => onCancel?.(), 500);
    } catch (err) {
      addToast("error", err instanceof Error ? err.message : "Failed to save");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-lg">
      <h2 className="mb-6 text-lg font-bold text-slate-900">
        {mode === "add" ? "Add Experience" : "Edit Experience"}
      </h2>

      <form onSubmit={handleSave} className="space-y-4">
        {/* Job Title */}
        <div>
          <label htmlFor="title" className="block text-sm font-semibold text-slate-900">
            Job Title
          </label>
          <input
            id="title"
            type="text"
            value={formData.title}
            onChange={handleInputChange("title")}
            placeholder="e.g., Software Engineer"
            disabled={loading}
            className={`mt-2 w-full rounded-md border px-4 py-2 text-sm transition ${
              errors.title ? "border-red-500" : "border-slate-300"
            } focus:outline-none focus:ring-2 focus:ring-emerald-500`}
            aria-invalid={!!errors.title}
            aria-describedby={errors.title ? "title-error" : undefined}
          />
          {errors.title && (
            <p id="title-error" className="mt-1 flex items-center gap-1 text-sm text-red-600">
              <AlertCircle className="h-4 w-4" /> {errors.title}
            </p>
          )}
        </div>

        {/* Company */}
        <div>
          <label htmlFor="company" className="block text-sm font-semibold text-slate-900">
            Company
          </label>
          <input
            id="company"
            type="text"
            value={formData.company}
            onChange={handleInputChange("company")}
            placeholder="e.g., Tech Solutions Ltd"
            disabled={loading}
            className={`mt-2 w-full rounded-md border px-4 py-2 text-sm transition ${
              errors.company ? "border-red-500" : "border-slate-300"
            } focus:outline-none focus:ring-2 focus:ring-emerald-500`}
            aria-invalid={!!errors.company}
            aria-describedby={errors.company ? "company-error" : undefined}
          />
          {errors.company && (
            <p id="company-error" className="mt-1 flex items-center gap-1 text-sm text-red-600">
              <AlertCircle className="h-4 w-4" /> {errors.company}
            </p>
          )}
        </div>

        {/* Start Date */}
        <div>
          <label htmlFor="start-date" className="block text-sm font-semibold text-slate-900">
            Start Date
          </label>
          <input
            id="start-date"
            type="date"
            value={formData.startDate}
            onChange={handleInputChange("startDate")}
            disabled={loading}
            className={`mt-2 w-full rounded-md border px-4 py-2 text-sm transition ${
              errors.startDate ? "border-red-500" : "border-slate-300"
            } focus:outline-none focus:ring-2 focus:ring-emerald-500`}
            aria-invalid={!!errors.startDate}
            aria-describedby={errors.startDate ? "start-date-error" : undefined}
          />
          {errors.startDate && (
            <p id="start-date-error" className="mt-1 flex items-center gap-1 text-sm text-red-600">
              <AlertCircle className="h-4 w-4" /> {errors.startDate}
            </p>
          )}
        </div>

        {/* Currently Working Checkbox */}
        <div className="flex items-center gap-2">
          <input
            id="currently-working"
            type="checkbox"
            checked={formData.currentlyWorking}
            onChange={handleCheckboxChange}
            disabled={loading}
            className="h-4 w-4 rounded border-slate-300"
            aria-label="I currently work here"
          />
          <label htmlFor="currently-working" className="text-sm font-medium text-slate-700">
            I currently work here
          </label>
        </div>

        {/* End Date */}
        {!formData.currentlyWorking && (
          <div>
            <label htmlFor="end-date" className="block text-sm font-semibold text-slate-900">
              End Date
            </label>
            <input
              id="end-date"
              type="date"
              value={formData.endDate}
              onChange={handleInputChange("endDate")}
              disabled={loading}
              className={`mt-2 w-full rounded-md border px-4 py-2 text-sm transition ${
                errors.endDate ? "border-red-500" : "border-slate-300"
              } focus:outline-none focus:ring-2 focus:ring-emerald-500`}
              aria-invalid={!!errors.endDate}
              aria-describedby={errors.endDate ? "end-date-error" : undefined}
            />
            {errors.endDate && (
              <p id="end-date-error" className="mt-1 flex items-center gap-1 text-sm text-red-600">
                <AlertCircle className="h-4 w-4" /> {errors.endDate}
              </p>
            )}
          </div>
        )}

        {/* Description */}
        <div>
          <label htmlFor="description" className="block text-sm font-semibold text-slate-900">
            Description <span className="text-xs font-normal text-slate-500">(Optional)</span>
          </label>
          <textarea
            id="description"
            value={formData.description}
            onChange={handleInputChange("description")}
            placeholder="Describe your responsibilities and achievements..."
            maxLength={1000}
            rows={4}
            disabled={loading}
            className={`mt-2 w-full rounded-md border px-4 py-2 text-sm transition ${
              errors.description ? "border-red-500" : "border-slate-300"
            } focus:outline-none focus:ring-2 focus:ring-emerald-500`}
            aria-invalid={!!errors.description}
            aria-describedby={errors.description ? "description-error" : undefined}
          />
          {errors.description && (
            <p id="description-error" className="mt-1 flex items-center gap-1 text-sm text-red-600">
              <AlertCircle className="h-4 w-4" /> {errors.description}
            </p>
          )}
          <p className="mt-1 text-xs text-slate-500">{formData.description.length}/1000 characters</p>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2 font-medium text-white transition hover:bg-emerald-700 disabled:bg-emerald-400"
            aria-label={`${mode === "add" ? "Add" : "Update"} experience`}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Saving...
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4" /> {mode === "add" ? "Add" : "Update"}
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
