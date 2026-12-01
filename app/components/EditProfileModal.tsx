"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import EditProfileForm from "./EditProfileForm";

interface ProfileFormData {
  headline: string;
  bio: string;
  skills: string[];
  experience: Array<{ title: string; company: string; duration: string }>;
  education: Array<{ programme: string; institution: string; year: string }>;
}

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: ProfileFormData;
  onSave?: (data: ProfileFormData) => Promise<void>;
}

export default function EditProfileModal({
  isOpen,
  onClose,
  initialData,
  onSave,
}: EditProfileModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
      return () => {
        document.removeEventListener("keydown", handleEscape);
        document.body.style.overflow = "unset";
      };
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === modalRef.current) {
      onClose();
    }
  };

  return (
    <>
      {/* Overlay Backdrop */}
      <div
        ref={modalRef}
        className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
        onClick={handleBackdropClick}
        role="presentation"
      >
        {/* Modal Container */}
        <div
          className="relative w-full max-w-2xl rounded-lg bg-white shadow-2xl sm:max-w-3xl"
          role="dialog"
          aria-labelledby="edit-profile-title"
          aria-modal="true"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 id="edit-profile-title" className="text-xl font-bold text-slate-900">
              Edit Profile
            </h2>
            <button
              onClick={onClose}
              className="rounded-md p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Content */}
          <div className="max-h-[calc(100vh-200px)] overflow-y-auto p-6">
            <EditProfileForm initialData={initialData} onSave={onSave} onCancel={onClose} />
          </div>
        </div>
      </div>
    </>
  );
}
