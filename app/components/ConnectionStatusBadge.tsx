'use client';

import React, { useState, useCallback } from 'react';
import { UserPlus, Clock, CheckCircle, XCircle } from 'lucide-react';

type ConnectionStatus = 'connected' | 'pending' | 'requested' | 'not_connected';

interface ConnectionStatusBadgeProps {
  status?: ConnectionStatus;
  onConnect?: () => Promise<void>;
  onCancel?: () => Promise<void>;
  onAccept?: () => Promise<void>;
  onRemove?: () => Promise<void>;
  isLoading?: boolean;
  userId?: string;
}

const statusConfig = {
  connected: {
    label: 'Connected',
    icon: CheckCircle,
    bgColor: 'bg-green-50',
    textColor: 'text-green-700',
    borderColor: 'border-green-200'
  },
  pending: {
    label: 'Pending Response',
    icon: Clock,
    bgColor: 'bg-yellow-50',
    textColor: 'text-yellow-700',
    borderColor: 'border-yellow-200'
  },
  requested: {
    label: 'Requested',
    icon: Clock,
    bgColor: 'bg-emerald-50',
    textColor: 'text-emerald-700',
    borderColor: 'border-emerald-200'
  },
  not_connected: {
    label: 'Not Connected',
    icon: UserPlus,
    bgColor: 'bg-gray-50',
    textColor: 'text-gray-700',
    borderColor: 'border-gray-200'
  }
};

const ConnectionStatusBadge = React.memo<ConnectionStatusBadgeProps>(({
  status = 'not_connected',
  onConnect,
  onCancel,
  onAccept,
  onRemove,
  isLoading = false,
  userId
}) => {
  const [loading, setLoading] = useState(false);
  const config = statusConfig[status];
  const Icon = config.icon;

  const handleAction = useCallback(async (callback?: () => Promise<void>) => {
    if (!callback || loading) return;

    setLoading(true);
    try {
      await callback();
    } finally {
      setLoading(false);
    }
  }, [loading]);

  const isDisabled = isLoading || loading;

  return (
    <div className="inline-flex items-center gap-3">
      <div
        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all ${config.bgColor} ${config.textColor} ${config.borderColor}`}
      >
        <Icon size={16} />
        <span className="text-sm font-medium">{config.label}</span>
      </div>

      {status === 'not_connected' && onConnect && (
        <button
          onClick={() => handleAction(onConnect)}
          disabled={isDisabled}
          className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-600 text-white rounded-full hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
        >
          <UserPlus size={16} />
          <span>Connect</span>
        </button>
      )}

      {status === 'requested' && onCancel && (
        <button
          onClick={() => handleAction(onCancel)}
          disabled={isDisabled}
          className="inline-flex items-center gap-2 px-3 py-1.5 bg-gray-200 text-gray-700 rounded-full hover:bg-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
        >
          <XCircle size={16} />
          <span>Cancel</span>
        </button>
      )}

      {status === 'pending' && (
        <div className="flex gap-2">
          {onAccept && (
            <button
              onClick={() => handleAction(onAccept)}
              disabled={isDisabled}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-full hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
            >
              <CheckCircle size={16} />
              <span>Accept</span>
            </button>
          )}
          {onCancel && (
            <button
              onClick={() => handleAction(onCancel)}
              disabled={isDisabled}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
            >
              <XCircle size={16} />
              <span>Decline</span>
            </button>
          )}
        </div>
      )}

      {status === 'connected' && onRemove && (
        <button
          onClick={() => handleAction(onRemove)}
          disabled={isDisabled}
          className="inline-flex items-center gap-2 px-3 py-1.5 bg-red-100 text-red-700 rounded-full hover:bg-red-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
        >
          <XCircle size={16} />
          <span>Remove</span>
        </button>
      )}

      {loading && (
        <span className="text-xs text-gray-500 ml-2">Processing...</span>
      )}
    </div>
  );
});

ConnectionStatusBadge.displayName = 'ConnectionStatusBadge';
export default ConnectionStatusBadge;
