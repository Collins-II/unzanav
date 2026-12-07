'use client';

import React, { useState, useCallback } from 'react';
import { ThumbsUp } from 'lucide-react';

interface Endorser {
  id: string;
  name: string;
  avatar?: string;
}

interface EndorsementBadgeProps {
  skillName: string;
  endorsementCount?: number;
  endorsers?: Endorser[];
  currentUserId?: string;
  onEndorse?: () => Promise<void>;
  isEndorsed?: boolean;
  isLoading?: boolean;
}

const EndorsementBadge = React.memo<EndorsementBadgeProps>(({
  skillName,
  endorsementCount = 0,
  endorsers = [],
  currentUserId,
  onEndorse,
  isEndorsed = false,
  isLoading = false
}) => {
  const [showEndorsers, setShowEndorsers] = useState(false);
  const [loading, setLoading] = useState(false);
  const [endorsed, setEndorsed] = useState(isEndorsed);
  const [count, setCount] = useState(endorsementCount);

  const topEndorsers = endorsers.slice(0, 3);

  const handleEndorse = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();

    if (!onEndorse || loading) return;

    const canEndorse = !endorsers.some(e => e.id === currentUserId);
    if (!canEndorse) {
      return;
    }

    setLoading(true);
    try {
      await onEndorse();
      setEndorsed(true);
      setCount(count + 1);
    } finally {
      setLoading(false);
    }
  }, [onEndorse, loading, endorsers, currentUserId, count]);

  return (
    <div className="inline-flex items-center gap-2">
      <div
        onMouseEnter={() => topEndorsers.length > 0 && setShowEndorsers(true)}
        onMouseLeave={() => setShowEndorsers(false)}
        className="relative inline-block"
      >
        <button className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full hover:bg-emerald-100 transition-colors text-sm font-medium">
          <span className="text-xs">{skillName}</span>
          <span className="ml-1 font-semibold">{count}</span>
        </button>

        {showEndorsers && topEndorsers.length > 0 && (
          <div className="absolute bottom-full left-0 mb-2 bg-white border border-gray-200 rounded-lg shadow-lg p-3 w-48 z-10">
            <p className="text-xs font-semibold text-gray-700 mb-2">Top Endorsers</p>
            <div className="space-y-2">
              {topEndorsers.map(endorser => (
                <div key={endorser.id} className="text-xs text-gray-600">
                  {endorser.name}
                </div>
              ))}
            </div>
            {endorsers.length > 3 && (
              <p className="text-xs text-gray-500 mt-2">
                +{endorsers.length - 3} more
              </p>
            )}
          </div>
        )}
      </div>

      {currentUserId && !endorsers.some(e => e.id === currentUserId) && (
        <button
          onClick={handleEndorse}
          disabled={loading || endorsed}
          className="p-1.5 text-gray-600 hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          title={endorsed ? 'Already endorsed' : 'Endorse this skill'}
        >
          <ThumbsUp size={16} fill={endorsed ? 'currentColor' : 'none'} />
        </button>
      )}
    </div>
  );
});

EndorsementBadge.displayName = 'EndorsementBadge';
export default EndorsementBadge;
