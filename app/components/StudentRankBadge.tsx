'use client';

import React, { useMemo } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface StudentRankBadgeProps {
  currentRank: number;
  totalParticipants: number;
  metricValue: number;
  previousRank?: number;
  metricLabel: string;
  programme?: string;
}

export const StudentRankBadge: React.FC<StudentRankBadgeProps> = ({
  currentRank,
  totalParticipants,
  metricValue,
  previousRank,
  metricLabel,
  programme,
}) => {
  const percentile = useMemo(() => {
    return Math.round(((totalParticipants - currentRank) / totalParticipants) * 100);
  }, [currentRank, totalParticipants]);

  const rankChange = useMemo(() => {
    if (!previousRank) return null;
    return previousRank - currentRank;
  }, [currentRank, previousRank]);

  const getRankColor = (rank: number) => {
    if (rank <= 10) return 'text-green-600 dark:text-green-400';
    if (rank <= 25) return 'text-emerald-600 dark:text-emerald-400';
    if (rank <= 50) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-orange-600 dark:text-orange-400';
  };

  const getPercentileColor = (percentile: number) => {
    if (percentile >= 80) return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300';
    if (percentile >= 60) return 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300';
    if (percentile >= 40) return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300';
    return 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300';
  };

  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 shadow-sm">
      {/* Header */}
      <div className="mb-6">
        <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">Your Rank</p>
        <div className="flex items-baseline gap-3">
          <span className={`text-4xl font-bold ${getRankColor(currentRank)}`}>
            #{currentRank}
          </span>
          <span className="text-lg text-gray-500 dark:text-gray-500">
            of {totalParticipants}
          </span>
        </div>
      </div>

      {/* Programme */}
      {programme && (
        <div className="mb-4 pb-4 border-b border-gray-200 dark:border-gray-700">
          <p className="text-xs text-gray-600 dark:text-gray-400 font-medium mb-1">Programme</p>
          <p className="text-sm font-medium text-gray-900 dark:text-white">{programme}</p>
        </div>
      )}

      {/* Metric Value */}
      <div className="mb-6 p-4 bg-gradient-to-br from-emerald-50 to-emerald-50/50 dark:from-emerald-900/20 dark:to-emerald-900/10 rounded-lg border border-emerald-100 dark:border-emerald-900/50">
        <p className="text-xs text-gray-600 dark:text-gray-400 font-medium mb-2">
          {metricLabel}
        </p>
        <div className="flex items-center justify-between">
          <span className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">
            {metricValue.toFixed(2)}
          </span>
          {rankChange !== null && (
            <div
              className={`flex items-center gap-1 px-3 py-1 rounded-lg font-semibold text-sm ${
                rankChange > 0
                  ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                  : rankChange < 0
                  ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
              }`}
            >
              {rankChange > 0 ? (
                <TrendingUp className="w-4 h-4" />
              ) : rankChange < 0 ? (
                <TrendingDown className="w-4 h-4" />
              ) : (
                <span>→</span>
              )}
              <span>{Math.abs(rankChange)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Percentile */}
      <div>
        <p className="text-xs text-gray-600 dark:text-gray-400 font-medium mb-2">
          Percentile
        </p>
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-emerald-600 transition-all duration-500"
                style={{ width: `${percentile}%` }}
              />
            </div>
          </div>
          <span className={`text-sm font-bold px-3 py-1 rounded-lg ${getPercentileColor(percentile)}`}>
            {percentile}%
          </span>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
          Top {percentile}% of all students
        </p>
      </div>

      {/* Trend indicator */}
      {rankChange !== null && (
        <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
          <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">
            {rankChange > 0 ? (
              <span className="text-green-600 dark:text-green-400">
                ↑ You&apos;ve moved up {rankChange} position{rankChange !== 1 ? 's' : ''} this week
              </span>
            ) : rankChange < 0 ? (
              <span className="text-orange-600 dark:text-orange-400">
                ↓ You&apos;ve moved down {Math.abs(rankChange)} position{Math.abs(rankChange) !== 1 ? 's' : ''} this week
              </span>
            ) : (
              <span className="text-gray-600 dark:text-gray-400">
                Your rank is stable this week
              </span>
            )}
          </p>
        </div>
      )}
    </div>
  );
};
