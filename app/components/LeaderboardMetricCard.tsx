'use client';

import React from 'react';
import { ChevronRight, Trophy, TrendingUp } from 'lucide-react';

interface StudentMetric {
  rank: number;
  name: string;
  metric: number;
}

interface LeaderboardMetricCardProps {
  metricLabel: string;
  metricIcon: React.ReactNode;
  topThree: StudentMetric[];
  userRank: number;
  userMetricValue: number;
  onViewFullLeaderboard?: () => void;
  isLoading?: boolean;
}

export const LeaderboardMetricCard: React.FC<LeaderboardMetricCardProps> = ({
  metricLabel,
  metricIcon,
  topThree,
  userRank,
  userMetricValue,
  onViewFullLeaderboard,
  isLoading = false,
}) => {
  const getMedalEmoji = (rank: number) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return null;
  };

  const getMedalColor = (rank: number) => {
    if (rank === 1) return 'from-yellow-400 to-yellow-600';
    if (rank === 2) return 'from-gray-300 to-gray-500';
    if (rank === 3) return 'from-orange-400 to-orange-600';
    return 'from-emerald-400 to-emerald-600';
  };

  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-50 to-emerald-50/50 dark:from-emerald-900/20 dark:to-emerald-900/10 px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="text-emerald-600 dark:text-emerald-400">
              {metricIcon}
            </div>
            <div>
              <h3 className="font-bold text-lg text-gray-900 dark:text-white">
                {metricLabel}
              </h3>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Top performers
              </p>
            </div>
          </div>
          <Trophy className="w-5 h-5 text-emerald-600 dark:text-emerald-400 opacity-50" />
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-12 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : topThree.length > 0 ? (
          <div className="space-y-3 mb-6">
            {topThree.map((student) => (
              <div
                key={student.rank}
                className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                {/* Rank Badge */}
                <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getMedalColor(student.rank)} flex items-center justify-center font-bold text-white text-sm flex-shrink-0`}>
                  {student.rank}
                </div>

                {/* Name and Medal */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-gray-900 dark:text-white truncate">
                      {student.name}
                    </p>
                    {getMedalEmoji(student.rank) && (
                      <span className="text-lg flex-shrink-0">
                        {getMedalEmoji(student.rank)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    #{student.rank} position
                  </p>
                </div>

                {/* Metric Value */}
                <div className="text-right flex-shrink-0">
                  <p className="font-bold text-gray-900 dark:text-white">
                    {student.metric.toFixed(2)}
                  </p>
                  <TrendingUp className="w-3 h-3 text-green-600 dark:text-green-400 ml-auto" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-gray-500 dark:text-gray-400">
            <Trophy className="w-8 h-8 mb-2 opacity-30" />
            <p className="text-sm">No data available</p>
          </div>
        )}

        {/* User's Position */}
        <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg border border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mb-1">
                Your Position
              </p>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                  #{userRank}
                </span>
                <span className="text-sm text-emerald-600 dark:text-emerald-400">
                  {userMetricValue.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* View Full Leaderboard Button */}
        {onViewFullLeaderboard && (
          <button
            onClick={onViewFullLeaderboard}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors font-medium text-sm"
          >
            View Full Leaderboard
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
