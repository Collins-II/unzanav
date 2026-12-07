"use client";

import { useState, useRef, useCallback } from "react";
import { Upload, X, Loader2, AlertCircle, CheckCircle, Image as ImageIcon } from "lucide-react";

interface ProfileImageUploadProps {
  currentImageUrl?: string;
  onUpload?: (file: File) => Promise<string>;
  onComplete?: (imageUrl: string) => void;
  maxSizeMB?: number;
}

interface Toast {
  id: string;
  type: "success" | "error";
  message: string;
}

const SUPPORTED_FORMATS = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const DEFAULT_MAX_SIZE_MB = 5;

export default function ProfileImageUpload({
  currentImageUrl,
  onUpload,
  onComplete,
  maxSizeMB = DEFAULT_MAX_SIZE_MB,
}: ProfileImageUploadProps) {
  const [preview, setPreview] = useState<string | null>(currentImageUrl || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const addToast = useCallback((type: "success" | "error", message: string) => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const validateFile = (file: File): string | null => {
    if (!SUPPORTED_FORMATS.includes(file.type)) {
      return `Unsupported format. Supported: ${SUPPORTED_FORMATS.map((f) => f.split("/")[1]).join(", ")}`;
    }

    const sizeMB = file.size / (1024 * 1024);
    if (sizeMB > maxSizeMB) {
      return `File size must be less than ${maxSizeMB}MB`;
    }

    return null;
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError("");
    const file = e.target.files?.[0];

    if (!file) return;

    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      addToast("error", validationError);
      return;
    }

    setSelectedFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onload = (event) => {
      setPreview(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      addToast("error", "Please select an image");
      return;
    }

    setLoading(true);
    try {
      if (onUpload) {
        const imageUrl = await onUpload(selectedFile);
        addToast("success", "Profile image updated!");
        setSelectedFile(null);
        onComplete?.(imageUrl);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to upload image";
      setError(errorMessage);
      addToast("error", errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = () => {
    setPreview(null);
    setSelectedFile(null);
    setError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-lg">
      {/* Title */}
      <h2 className="mb-4 text-lg font-bold text-slate-900">Profile Picture</h2>

      {/* Preview Area */}
      <div className="mb-4">
        {preview ? (
          <div className="relative">
            <div className="mb-3 overflow-hidden rounded-lg bg-slate-100">
              <img
                src={preview}
                alt="Profile preview"
                className="h-48 w-full object-cover"
              />
            </div>
            <button
              onClick={handleRemove}
              disabled={loading}
              className="absolute top-2 right-2 rounded-full bg-red-600 p-2 text-white hover:bg-red-700 disabled:opacity-50"
              aria-label="Remove image"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div
            onClick={() => !loading && fileInputRef.current?.click()}
            className="mb-4 flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 py-12 cursor-pointer transition hover:border-emerald-400 hover:bg-emerald-50"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                fileInputRef.current?.click();
              }
            }}
            aria-label="Upload profile image"
          >
            <ImageIcon className="mb-2 h-8 w-8 text-slate-400" />
            <p className="text-sm font-medium text-slate-900">Upload Profile Picture</p>
            <p className="mt-1 text-xs text-slate-500">PNG, JPG, WebP or GIF up to {maxSizeMB}MB</p>
          </div>
        )}
      </div>

      {/* File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={SUPPORTED_FORMATS.join(",")}
        onChange={handleFileSelect}
        disabled={loading}
        className="hidden"
        aria-label="Select profile image file"
      />

      {/* Error Message */}
      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-md bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* File Info */}
      {selectedFile && (
        <div className="mb-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-700">
          <p className="font-medium">{selectedFile.name}</p>
          <p className="text-xs">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-3">
        {preview ? (
          <>
            <button
              onClick={handleUpload}
              disabled={loading || !selectedFile}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2 font-medium text-white transition hover:bg-emerald-700 disabled:bg-emerald-400"
              aria-label="Upload image to cloud"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" /> Upload
                </>
              )}
            </button>
            {!selectedFile && (
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={loading}
                className="flex-1 rounded-md border border-slate-300 px-4 py-2 font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                aria-label="Change profile image"
              >
                Change
              </button>
            )}
          </>
        ) : (
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2 font-medium text-white transition hover:bg-emerald-700 disabled:bg-emerald-400"
            aria-label="Select profile image"
          >
            <Upload className="h-4 w-4" /> Choose Image
          </button>
        )}
      </div>

      {/* File Size Info */}
      <p className="mt-4 text-xs text-slate-500">
        Images are automatically optimized and may be compressed. Recommended size: 800x800px.
      </p>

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
