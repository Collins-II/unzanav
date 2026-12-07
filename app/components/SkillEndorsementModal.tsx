"use client";

import { useState, useCallback } from "react";
import { X, Loader2, AlertCircle, CheckCircle } from "lucide-react";

interface SkillEndorsementModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentName?: string;
  skills?: string[];
  endorsedSkills?: string[];
  onEndorse?: (skill: string) => Promise<void>;
}

interface Toast {
  id: string;
  type: "success" | "error";
  message: string;
}

export default function SkillEndorsementModal({
  isOpen,
  onClose,
  studentName = "Student",
  skills = ["React", "TypeScript", "Node.js", "Python", "UI Design"],
  endorsedSkills = [],
  onEndorse,
}: SkillEndorsementModalProps) {
  const [selectedSkill, setSelectedSkill] = useState("");
  const [loading, setLoading] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((type: "success" | "error", message: string) => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const handleEndorse = async () => {
    if (!selectedSkill) {
      addToast("error", "Please select a skill");
      return;
    }

    if (endorsedSkills.includes(selectedSkill)) {
      addToast("error", "You have already endorsed this skill");
      return;
    }

    setLoading(true);
    try {
      if (onEndorse) {
        await onEndorse(selectedSkill);
      }
      addToast("success", `Endorsed ${selectedSkill}!`);
      setSelectedSkill("");
      setTimeout(() => onClose(), 500);
    } catch (err) {
      addToast("error", err instanceof Error ? err.message : "Failed to endorse skill");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const availableSkills = skills.filter((s) => !endorsedSkills.includes(s));

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        onClick={onClose}
        role="presentation"
      >
        <div
          className="relative w-full max-w-sm rounded-lg bg-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-labelledby="skill-endorsement-title"
          aria-modal="true"
        >
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 id="skill-endorsement-title" className="text-lg font-bold text-slate-900">
              Endorse Skills
            </h2>
            <button
              onClick={onClose}
              className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="p-6">
            <p className="mb-4 text-sm text-slate-600">
              Endorse a skill for <span className="font-semibold">{studentName}</span>
            </p>

            {/* Skill Selection */}
            <div className="mb-6">
              <label htmlFor="skill-select" className="block text-sm font-semibold text-slate-900 mb-3">
                Available Skills
              </label>
              {availableSkills.length > 0 ? (
                <div className="space-y-2">
                  {availableSkills.map((skill) => (
                    <label
                      key={skill}
                      className="flex items-center rounded-md border border-slate-200 p-3 transition hover:bg-slate-50 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="skill"
                        value={skill}
                        checked={selectedSkill === skill}
                        onChange={(e) => setSelectedSkill(e.target.value)}
                        disabled={loading}
                        className="mr-3 h-4 w-4"
                        aria-label={`Select ${skill}`}
                      />
                      <span className="text-sm font-medium text-slate-700">{skill}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <div className="rounded-md bg-slate-50 p-4 text-center">
                  <p className="text-sm text-slate-600">All skills have been endorsed</p>
                </div>
              )}
            </div>

            {/* Endorsed Skills */}
            {endorsedSkills.length > 0 && (
              <div className="mb-6 rounded-md bg-emerald-50 p-4">
                <p className="mb-2 text-sm font-semibold text-emerald-900">Already Endorsed</p>
                <div className="flex flex-wrap gap-2">
                  {endorsedSkills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-200 px-3 py-1 text-xs font-medium text-emerald-700"
                    >
                      <CheckCircle className="h-3 w-3" /> {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={handleEndorse}
                disabled={loading || !selectedSkill || availableSkills.length === 0}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2 font-medium text-white transition hover:bg-emerald-700 disabled:bg-emerald-400"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Endorsing...
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4" /> Endorse
                  </>
                )}
              </button>
              <button
                onClick={onClose}
                disabled={loading}
                className="flex-1 rounded-md border border-slate-300 px-4 py-2 font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>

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
