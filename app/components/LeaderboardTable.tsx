'use client';

import React, { useState, useMemo } from 'react';
import { ChevronUp, ChevronDown, Trophy } from 'lucide-react';

interface LeaderboardEntry {
  id: string;
  rank: number;
  name: string;
  headline: string;
  metric: number;
  programme: string;
  isCurrentUser?: boolean;
  avatar?: string;
}

interface LeaderboardTableProps {
  data: LeaderboardEntry[];
  currentUserId?: string;
  metricLabel: string;
  isLoading?: boolean;
  itemsPerPage?: number;
  onRowClick?: (userId: string) => void;
}

type SortDirection = 'asc' | 'desc' | null;

export const LeaderboardTable: React.FC<LeaderboardTableProps> = ({
  data,
  currentUserId,
  metricLabel,
  isLoading = false,
  itemsPerPage = 10,
  onRowClick,
}) => {
  const [sortColumn, setSortColumn] = useState<'rank' | 'name' | 'metric'>('rank');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [currentPage, setCurrentPage] = useState(1);

  const handleSort = (column: 'rank' | 'name' | 'metric') => {
    if (sortColumn === column) {
      setSortDirection(
        sortDirection === 'asc' ? 'desc' : sortDirection === 'desc' ? null : 'asc'
      );
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const sortedData = useMemo(() => {
    const sorted = [...data];
    if (sortDirection && sortColumn) {
      sorted.sort((a, b) => {
        let aVal: any = a[sortColumn];
        let bVal: any = b[sortColumn];

        if (sortColumn === 'metric') {
          aVal = Number(aVal);
          bVal = Number(bVal);
        }

        if (typeof aVal === 'string') aVal = aVal.toLowerCase();
        if (typeof bVal === 'string') bVal = bVal.toLowerCase();

        return sortDirection === 'asc' ? (aVal > bVal ? 1 : -1) : aVal < bVal ? 1 : -1;
      });
    }
    return sorted;
  }, [data, sortColumn, sortDirection]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedData.slice(start, start + itemsPerPage);
  }, [sortedData, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(sortedData.length / itemsPerPage);

  const SortIcon: React.FC<{ column: 'rank' | 'name' | 'metric' }> = ({ column }) => {
    if (sortColumn !== column) return <ChevronUp className="w-4 h-4 opacity-30" />;
    return sortDirection === 'asc' ? (
      <ChevronUp className="w-4 h-4" />
    ) : sortDirection === 'desc' ? (
      <ChevronDown className="w-4 h-4" />
    ) : (
      <ChevronUp className="w-4 h-4 opacity-30" />
    );
  };

  const SkeletonRow = () => (
    <tr className="border-b border-gray-200 dark:border-gray-700">
      {[...Array(5)].map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
        </td>
      ))}
    </tr>
  );

  if (isLoading) {
    return (
      <div className="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 dark:bg-gray-800">
              <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300">Rank</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300">Name</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300">Headline</th>
              <th className="px-4 py-3 text-right font-semibold text-gray-700 dark:text-gray-300">{metricLabel}</th>
              <th className="px-4 py-3 text-center font-semibold text-gray-700 dark:text-gray-300">Status</th>
            </tr>
          </thead>
          <tbody>
            {[...Array(5)].map((_, i) => (
              <SkeletonRow key={i} />
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (sortedData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 rounded-lg border border-gray-200 dark:border-gray-700">
        <Trophy className="w-12 h-12 text-gray-300 dark:text-gray-600 mb-3" />
        <p className="text-gray-500 dark:text-gray-400">No leaderboard data available</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
              <th
                className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                onClick={() => handleSort('rank')}
              >
                <div className="flex items-center gap-2">
                  Rank
                  <SortIcon column="rank" />
                </div>
              </th>
              <th
                className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                onClick={() => handleSort('name')}
              >
                <div className="flex items-center gap-2">
                  Name
                  <SortIcon column="name" />
                </div>
              </th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300">Headline</th>
              <th
                className="px-4 py-3 text-right font-semibold text-gray-700 dark:text-gray-300 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                onClick={() => handleSort('metric')}
              >
                <div className="flex items-center justify-end gap-2">
                  {metricLabel}
                  <SortIcon column="metric" />
                </div>
              </th>
              <th className="px-4 py-3 text-center font-semibold text-gray-700 dark:text-gray-300">Status</th>
            </tr>
          </thead>
          <tbody>
            {paginatedData.map((entry) => (
              <tr
                key={entry.id}
                onClick={() => onRowClick?.(entry.id)}
                className={`border-b border-gray-200 dark:border-gray-700 transition ${
                  entry.isCurrentUser
                    ? 'bg-emerald-50 dark:bg-emerald-900/20 hover:bg-emerald-100 dark:hover:bg-emerald-900/40'
                    : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                } ${onRowClick ? 'cursor-pointer' : ''}`}
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-lg text-gray-900 dark:text-white">{entry.rank}</span>
                    {entry.rank <= 3 && (
                      <span className={`text-xs font-bold px-2 py-1 rounded ${
                        entry.rank === 1 ? 'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200' :
                        entry.rank === 2 ? 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200' :
                        'bg-orange-100 dark:bg-orange-900 text-orange-800 dark:text-orange-200'
                      }`}>
                        {entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : '🥉'}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-gray-900 dark:text-white">{entry.name}</p>
                </td>
                <td className="px-4 py-3">
                  <p className="text-sm text-gray-600 dark:text-gray-400">{entry.headline}</p>
                </td>
                <td className="px-4 py-3 text-right">
                  <span className="font-semibold text-gray-900 dark:text-white">{entry.metric.toFixed(2)}</span>
                </td>
                <td className="px-4 py-3 text-center">
                  {entry.isCurrentUser && (
                    <span className="inline-block px-2 py-1 text-xs font-semibold bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 rounded">
                      You
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, sortedData.length)} of {sortedData.length}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 rounded border border-gray-300 dark:border-gray-600 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-800 transition"
            >
              Previous
            </button>
            <div className="flex items-center gap-1">
              {[...Array(Math.min(5, totalPages))].map((_, i) => {
                const page = i + 1;
                return (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-8 h-8 rounded transition ${
                      currentPage === page
                        ? 'bg-emerald-600 text-white'
                        : 'border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {page}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1 rounded border border-gray-300 dark:border-gray-600 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-800 transition"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
