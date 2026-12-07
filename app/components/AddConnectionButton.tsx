'use client';

import React, { useState, useCallback } from 'react';
import { Plus, AlertCircle, CheckCircle } from 'lucide-react';

interface AddConnectionButtonProps {
  onConnect?: (message?: string) => Promise<void>;
  isLoading?: boolean;
  onSuccess?: () => void;
  onError?: (error: string) => void;
  preventDuplicates?: boolean;
  existingConnectionIds?: string[];
}

const AddConnectionButton = React.memo<AddConnectionButtonProps>(({
  onConnect,
  isLoading = false,
  onSuccess,
  onError,
  preventDuplicates = true,
  existingConnectionIds = []
}) => {
  const [showModal, setShowModal] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleSubmit = useCallback(async () => {
    if (!onConnect) return;

    if (!message.trim()) {
      setToast({ type: 'error', message: 'Please enter a message' });
      return;
    }

    setLoading(true);
    try {
      await onConnect(message);
      setToast({ type: 'success', message: 'Connection request sent!' });
      setMessage('');
      setShowModal(false);
      onSuccess?.();

      setTimeout(() => setToast(null), 3000);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to send request';
      setToast({ type: 'error', message: errorMessage });
      onError?.(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [message, onConnect, onSuccess, onError]);

  const isDisabled = isLoading || loading || !onConnect;

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        disabled={isDisabled}
        className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Plus size={18} />
        <span>Add Connection</span>
      </button>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full mx-4 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Add New Connection
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Optional Message
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Hi! I'd like to connect with you..."
                  disabled={loading}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none h-24 disabled:bg-gray-50"
                />
                <p className="text-xs text-gray-500 mt-1">
                  {message.length}/300 characters
                </p>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowModal(false);
                  setMessage('');
                  setToast(null);
                }}
                disabled={loading}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading || !message.trim()}
                className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Sending...' : 'Send Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          className={`fixed bottom-4 right-4 p-4 rounded-lg shadow-lg flex items-center gap-3 ${
            toast.type === 'success'
              ? 'bg-green-50 text-green-800 border border-green-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle size={20} />
          ) : (
            <AlertCircle size={20} />
          )}
          <span className="text-sm">{toast.message}</span>
        </div>
      )}
    </>
  );
});

AddConnectionButton.displayName = 'AddConnectionButton';
export default AddConnectionButton;
