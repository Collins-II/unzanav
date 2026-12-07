"use client";

import { useState, useCallback } from "react";
import { X, Loader2, AlertCircle, CheckCircle } from "lucide-react";

interface AddConnectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSend?: (studentId: string, message?: string) => Promise<void>;
}

interface ValidationErrors {
  [key: string]: string;
}

interface Toast {
  id: string;
  type: "success" | "error";
  message: string;
}

export default function AddConnectionModal({
  isOpen,
  onClose,
  onSend,
}: AddConnectionModalProps) {
  const [selectedStudent, setSelectedStudent] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [students, setStudents] = useState<Array<{ id: string; name: string; programme: string }>>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const addToast = useCallback((type: "success" | "error", message: string) => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const handleSearchStudents = useCallback(
    async (query: string) => {
      if (!query.trim()) {
        setStudents([]);
        return;
      }

      setSearchQuery(query);
      
      // Placeholder for API call
      const mockStudents = [
        { id: "1", name: "John Mulenga", programme: "Computer Science" },
        { id: "2", name: "Jane Kaponda", programme: "Information Technology" },
        { id: "3", name: "James Daka", programme: "Software Engineering" },
      ].filter(
        (s) =>
          s.name.toLowerCase().includes(query.toLowerCase()) ||
          s.programme.toLowerCase().includes(query.toLowerCase())
      );

      setStudents(mockStudents);
    },
    []
  );

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: ValidationErrors = {};

    if (!selectedStudent.trim()) {
      newErrors.student = "Please select a student";
    }

    if (message.length > 500) {
      newErrors.message = "Message must be 500 characters or less";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      addToast("error", "Please fix the errors");
      return;
    }

    setLoading(true);
    try {
      if (onSend) {
        await onSend(selectedStudent, message || undefined);
      }
      addToast("success", "Connection request sent!");
      setSelectedStudent("");
      setMessage("");
      setSearchQuery("");
      setStudents([]);
      setTimeout(() => onClose(), 500);
    } catch (err) {
      addToast("error", err instanceof Error ? err.message : "Failed to send request");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        onClick={onClose}
        role="presentation"
      >
        <div
          className="relative w-full max-w-md rounded-lg bg-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-labelledby="add-connection-title"
          aria-modal="true"
        >
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 id="add-connection-title" className="text-lg font-bold text-slate-900">
              Add Connection
            </h2>
            <button
              onClick={onClose}
              className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSend} className="space-y-4 p-6">
            {/* Student Search */}
            <div>
              <label htmlFor="student-search" className="block text-sm font-semibold text-slate-900">
                Search Student
              </label>
              <input
                id="student-search"
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchStudents(e.target.value)}
                placeholder="Start typing name or programme..."
                disabled={loading}
                className={`mt-2 w-full rounded-md border px-4 py-2 text-sm transition ${
                  errors.student ? "border-red-500" : "border-slate-300"
                } focus:outline-none focus:ring-2 focus:ring-emerald-500`}
                aria-invalid={!!errors.student}
                aria-describedby={errors.student ? "student-error" : undefined}
              />
              {errors.student && (
                <p id="student-error" className="mt-1 flex items-center gap-1 text-sm text-red-600">
                  <AlertCircle className="h-4 w-4" /> {errors.student}
                </p>
              )}

              {/* Search Results */}
              {students.length > 0 && (
                <div className="mt-2 max-h-48 space-y-1 overflow-y-auto rounded-md border border-slate-200">
                  {students.map((student) => (
                    <button
                      key={student.id}
                      type="button"
                      onClick={() => {
                        setSelectedStudent(student.id);
                        setSearchQuery(student.name);
                        setStudents([]);
                      }}
                      className={`w-full px-4 py-2 text-left text-sm transition ${
                        selectedStudent === student.id
                          ? "bg-emerald-50 text-emerald-700"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="font-medium">{student.name}</div>
                      <div className="text-xs text-slate-500">{student.programme}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Message Field */}
            <div>
              <label htmlFor="connection-message" className="block text-sm font-semibold text-slate-900">
                Message <span className="text-xs font-normal text-slate-500">(Optional)</span>
              </label>
              <textarea
                id="connection-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Add a personal message..."
                maxLength={500}
                rows={3}
                disabled={loading}
                className={`mt-2 w-full rounded-md border border-slate-300 px-4 py-2 text-sm transition focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                  errors.message ? "border-red-500" : ""
                }`}
                aria-invalid={!!errors.message}
                aria-describedby={errors.message ? "message-error" : undefined}
              />
              {errors.message && (
                <p id="message-error" className="mt-1 flex items-center gap-1 text-sm text-red-600">
                  <AlertCircle className="h-4 w-4" /> {errors.message}
                </p>
              )}
              <p className="mt-1 text-xs text-slate-500">{message.length}/500 characters</p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2 font-medium text-white transition hover:bg-emerald-700 disabled:bg-emerald-400"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Sending...
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4" /> Send Request
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="flex-1 rounded-md border border-slate-300 px-4 py-2 font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </form>

          {/* Toast Notifications */}
          <div className="absolute bottom-4 right-4 space-y-2">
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
      </div>
    </>
  );
}
