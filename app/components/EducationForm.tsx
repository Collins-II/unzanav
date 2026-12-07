"use client";

import { useState, useCallback } from "react";
import { X, Loader2, AlertCircle, CheckCircle } from "lucide-react";

interface EducationFormData {
  programme: string;
  institution: string;
  startDate: string;
  endDate: string;
  currentlyStudying: boolean;
}

interface EducationFormProps {
  initialData?: EducationFormData;
  onSave?: (data: EducationFormData) => Promise<void>;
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

const validateForm = (data: EducationFormData): ValidationErrors => {
  const errors: ValidationErrors = {};

  if (!data.programme.trim()) errors.programme = "Programme is required";
  if (!data.institution.trim()) errors.institution = "Institution is required";
  if (!data.startDate) errors.startDate = "Start date is required";

  if (!data.currentlyStudying && !data.endDate) {
    errors.endDate = "End date is required if not currently studying";
  }

  if (data.startDate && data.endDate && !data.currentlyStudying) {
    if (new Date(data.startDate) > new Date(data.endDate)) {
      errors.endDate = "End date must be after start date";
    }
  }

  return errors;
};

export default function EducationForm({
  initialData = {
    programme: "",
    institution: "",
    startDate: "",
    endDate: "",
    currentlyStudying: false,
  },
  onSave,
  onCancel,
  mode = "add",
}: EducationFormProps) {
  const [formData, setFormData] = useState<EducationFormData>(initialData);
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

  const handleInputChange = (field: keyof Omit<EducationFormData, "currentlyStudying">) => (
    e: React.ChangeEvent<HTMLInputElement>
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
    setFormData((prev) => ({ ...prev, currentlyStudying: e.target.checked }));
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
      addToast("success", `Education ${mode === "add" ? "added" : "updated"} successfully`);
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
        {mode === "add" ? "Add Education" : "Edit Education"}
      </h2>

      <form onSubmit={handleSave} className="space-y-4">
        {/* Programme */}
        <div>
          <label htmlFor="programme" className="block text-sm font-semibold text-slate-900">
            Degree/Programme
          </label>
          <input
            id="programme"
            type="text"
            value={formData.programme}
            onChange={handleInputChange("programme")}
            placeholder="e.g., Bachelor of Science in Computer Science"
            disabled={loading}
            className={`mt-2 w-full rounded-md border px-4 py-2 text-sm transition ${
              errors.programme ? "border-red-500" : "border-slate-300"
            } focus:outline-none focus:ring-2 focus:ring-emerald-500`}
            aria-invalid={!!errors.programme}
            aria-describedby={errors.programme ? "programme-error" : undefined}
          />
          {errors.programme && (
            <p id="programme-error" className="mt-1 flex items-center gap-1 text-sm text-red-600">
              <AlertCircle className="h-4 w-4" /> {errors.programme}
            </p>
          )}
        </div>

        {/* Institution */}
        <div>
          <label htmlFor="institution" className="block text-sm font-semibold text-slate-900">
            Institution/University
          </label>
          <input
            id="institution"
            type="text"
            value={formData.institution}
            onChange={handleInputChange("institution")}
            placeholder="e.g., University of Zambia"
            disabled={loading}
            className={`mt-2 w-full rounded-md border px-4 py-2 text-sm transition ${
              errors.institution ? "border-red-500" : "border-slate-300"
            } focus:outline-none focus:ring-2 focus:ring-emerald-500`}
            aria-invalid={!!errors.institution}
            aria-describedby={errors.institution ? "institution-error" : undefined}
          />
          {errors.institution && (
            <p id="institution-error" className="mt-1 flex items-center gap-1 text-sm text-red-600">
              <AlertCircle className="h-4 w-4" /> {errors.institution}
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

        {/* Currently Studying Checkbox */}
        <div className="flex items-center gap-2">
          <input
            id="currently-studying"
            type="checkbox"
            checked={formData.currentlyStudying}
            onChange={handleCheckboxChange}
            disabled={loading}
            className="h-4 w-4 rounded border-slate-300"
            aria-label="I am currently studying here"
          />
          <label htmlFor="currently-studying" className="text-sm font-medium text-slate-700">
            I am currently studying here
          </label>
        </div>

        {/* End Date */}
        {!formData.currentlyStudying && (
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

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2 font-medium text-white transition hover:bg-emerald-700 disabled:bg-emerald-400"
            aria-label={`${mode === "add" ? "Add" : "Update"} education`}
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
