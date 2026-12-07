'use client';

import React, { useState, useCallback, useMemo } from 'react';
import { ChevronRight, Trash2, UserCheck, UserX, Search } from 'lucide-react';

interface Connection {
  id: string;
  name: string;
  headline: string;
  avatar?: string;
  mutualConnections: number;
  status: 'connected' | 'pending' | 'requested';
}

interface ConnectionsListProps {
  connections?: Connection[];
  isLoading?: boolean;
  error?: string;
  onAccept?: (connectionId: string) => Promise<void>;
  onReject?: (connectionId: string) => Promise<void>;
  onRemove?: (connectionId: string) => Promise<void>;
  onViewProfile?: (connectionId: string) => void;
  itemsPerPage?: number;
}

const ConnectionsList = React.memo<ConnectionsListProps>(({
  connections = [],
  isLoading = false,
  error,
  onAccept,
  onReject,
  onRemove,
  onViewProfile,
  itemsPerPage = 10
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const filteredConnections = useMemo(() => {
    return connections.filter(conn =>
      conn.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conn.headline.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [connections, searchTerm]);

  const totalPages = Math.ceil(filteredConnections.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const displayedConnections = filteredConnections.slice(startIndex, startIndex + itemsPerPage);

  const handleAccept = useCallback(async (connectionId: string) => {
    if (!onAccept) return;
    setLoadingId(connectionId);
    try {
      await onAccept(connectionId);
    } finally {
      setLoadingId(null);
    }
  }, [onAccept]);

  const handleReject = useCallback(async (connectionId: string) => {
    if (!onReject) return;
    setLoadingId(connectionId);
    try {
      await onReject(connectionId);
    } finally {
      setLoadingId(null);
    }
  }, [onReject]);

  const handleRemove = useCallback(async (connectionId: string) => {
    if (!onRemove) return;
    setLoadingId(connectionId);
    try {
      await onRemove(connectionId);
    } finally {
      setLoadingId(null);
    }
  }, [onRemove]);

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
        {error}
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="animate-pulse rounded-lg bg-gray-200 h-24" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="relative">
        <Search className="absolute left-3 top-3 text-gray-400" size={20} />
        <input
          type="text"
          placeholder="Search connections..."
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setCurrentPage(1);
          }}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      {filteredConnections.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          No connections found
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {displayedConnections.map(connection => (
              <div
                key={connection.id}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
              >
                <div
                  className="flex-1 cursor-pointer"
                  onClick={() => onViewProfile?.(connection.id)}
                >
                  <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                    {connection.name}
                    <ChevronRight size={16} className="text-gray-400" />
                  </h3>
                  <p className="text-sm text-gray-600">{connection.headline}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {connection.mutualConnections} mutual connections
                  </p>
                </div>

                <div className="flex gap-2 ml-4">
                  {connection.status === 'pending' && (
                    <>
                      <button
                        onClick={() => handleAccept(connection.id)}
                        disabled={loadingId === connection.id}
                        className="p-2 hover:bg-green-100 text-green-700 rounded transition-colors disabled:opacity-50"
                      >
                        <UserCheck size={18} />
                      </button>
                      <button
                        onClick={() => handleReject(connection.id)}
                        disabled={loadingId === connection.id}
                        className="p-2 hover:bg-red-100 text-red-700 rounded transition-colors disabled:opacity-50"
                      >
                        <UserX size={18} />
                      </button>
                    </>
                  )}
                  {connection.status === 'connected' && (
                    <button
                      onClick={() => handleRemove(connection.id)}
                      disabled={loadingId === connection.id}
                      className="p-2 hover:bg-red-100 text-red-700 rounded transition-colors disabled:opacity-50"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-3 py-2 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50"
              >
                Previous
              </button>
              <span className="px-3 py-2 text-sm text-gray-600">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-2 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
});

ConnectionsList.displayName = 'ConnectionsList';
export default ConnectionsList;
