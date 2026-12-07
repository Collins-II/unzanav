'use client';

import React, { useMemo } from 'react';
import { ChevronRight, Trophy } from 'lucide-react';

interface LeaderboardCardProps {
  rank: number;
  name: string;
  headline: string;
  metric: number;
  programme: string;
  avatar?: string;
  isCurrentUser?: boolean;
  previousRank?: number;
  onViewProfile?: () => void;
  metricLabel: string;
}

export const LeaderboardCard: React.FC<LeaderboardCardProps> = ({
  rank,
  name,
  headline,
  metric,
  programme,
  avatar,
  isCurrentUser = false,
  previousRank,
  onViewProfile,
  metricLabel,
}) => {
  const rankChange = useMemo(() => {
    if (!previousRank) return null;
    return previousRank - rank;
  }, [rank, previousRank]);

  const getRankBadgeColor = (rank: number) => {
    if (rank === 1) return 'from-yellow-400 to-yellow-600';
    if (rank === 2) return 'from-gray-300 to-gray-500';
    if (rank === 3) return 'from-orange-400 to-orange-600';
    return 'from-emerald-400 to-emerald-600';
  };

  const getMedalEmoji = (rank: number) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return null;
  };

  return (
    <div
      className={`relative rounded-xl border transition-all duration-300 ${
        isCurrentUser
          ? 'border-emerald-400 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 shadow-lg'
          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 shadow-sm hover:shadow-md'
      }`}
    >
      {/* Rank Badge */}
      <div className={`absolute -top-3 -left-3 w-16 h-16 rounded-full bg-gradient-to-br ${getRankBadgeColor(rank)} flex items-center justify-center font-bold text-white text-xl shadow-lg transform transition-transform duration-300 hover:scale-110`}>
        <div className="text-center">
          <div>{rank}</div>
          {getMedalEmoji(rank) && (
            <div className="text-xs mt-1">{getMedalEmoji(rank)}</div>
          )}
        </div>
      </div>

      {/* Current User Indicator */}
      {isCurrentUser && (
        <div className="absolute top-4 right-4">
          <span className="inline-block px-2 py-1 text-xs font-semibold bg-emerald-600 text-white rounded-full">
            YOU
          </span>
        </div>
      )}

      <div className="p-6 pt-8">
        {/* Header with Avatar and Name */}
        <div className="flex items-start gap-4 mb-4">
          {avatar && (
            <img
              src={avatar}
              alt={name}
              className="w-12 h-12 rounded-full object-cover flex-shrink-0"
            />
          )}
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-lg text-gray-900 dark:text-white truncate">
              {name}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
              {headline}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
              {programme}
            </p>
          </div>
        </div>

        {/* Metric Display */}
        <div className="mb-4 p-4 bg-gradient-to-r from-gray-50 to-transparent dark:from-gray-800 dark:to-transparent rounded-lg">
          <p className="text-xs text-gray-600 dark:text-gray-400 font-medium mb-1">
            {metricLabel}
          </p>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-gray-900 dark:text-white">
              {metric.toFixed(2)}
            </span>
            {rankChange !== null && (
              <div
                className={`flex items-center gap-1 text-sm font-semibold ${
                  rankChange > 0
                    ? 'text-green-600 dark:text-green-400'
                    : rankChange < 0
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-gray-600 dark:text-gray-400'
                }`}
              >
                <span>{rankChange > 0 ? '↑' : rankChange < 0 ? '↓' : '→'}</span>
                <span>{Math.abs(rankChange)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer Action */}
        {onViewProfile && (
          <button
            onClick={onViewProfile}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors font-medium"
          >
            View Profile
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Top 3 Highlight Border */}
      {rank <= 3 && (
        <div className="absolute inset-0 rounded-xl border-2 pointer-events-none">
          <div
            className={`absolute inset-0 rounded-xl opacity-10 bg-gradient-to-br ${getRankBadgeColor(rank)}`}
          />
        </div>
      )}
    </div>
  );
};
