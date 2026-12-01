/**
 * Leaderboard Demo - Example Page
 * This file demonstrates how to integrate all leaderboard components
 * Copy and adapt this for your actual leaderboard page
 */

'use client';

import React, { useState, useEffect } from 'react';
import {
  LeaderboardTable,
  LeaderboardTypeSelector,
  LeaderboardCard,
  StudentRankBadge,
  LeaderboardProgrammeFilter,
  LeaderboardMetricCard,
  type LeaderboardType,
} from '@/app/components';

// Mock data - replace with actual API calls
const MOCK_STUDENTS = [
  {
    id: '1',
    rank: 1,
    name: 'Jane Smith',
    headline: 'Computer Science Major | AI Enthusiast',
    metric: 3.95,
    programme: 'B.Sc Computer Science',
    isCurrentUser: false,
    previousRank: 2,
  },
  {
    id: '2',
    rank: 2,
    name: 'John Doe',
    headline: 'Software Engineer | Full-stack Developer',
    metric: 3.89,
    programme: 'B.Sc Software Engineering',
    isCurrentUser: false,
    previousRank: 1,
  },
  {
    id: '3',
    rank: 3,
    name: 'Alice Johnson',
    headline: 'Business Analyst | Data Scientist',
    metric: 3.87,
    programme: 'B.Comm',
    isCurrentUser: false,
    previousRank: 3,
  },
  {
    id: '4',
    rank: 4,
    name: 'You (Current User)',
    headline: 'Full Stack Developer | Cloud Enthusiast',
    metric: 3.82,
    programme: 'B.Sc Computer Science',
    isCurrentUser: true,
    previousRank: 6,
  },
  {
    id: '5',
    rank: 5,
    name: 'Bob Wilson',
    headline: 'Mobile Developer | UI/UX Designer',
    metric: 3.78,
    programme: 'B.Sc Software Engineering',
    isCurrentUser: false,
    previousRank: 5,
  },
  {
    id: '6',
    rank: 6,
    name: 'Carol Davis',
    headline: 'Data Analyst | Business Intelligence',
    metric: 3.75,
    programme: 'B.Comm',
    isCurrentUser: false,
    previousRank: 4,
  },
  {
    id: '7',
    rank: 7,
    name: 'David Brown',
    headline: 'Systems Administrator | DevOps Engineer',
    metric: 3.71,
    programme: 'B.Sc Computer Science',
    isCurrentUser: false,
    previousRank: 7,
  },
  {
    id: '8',
    rank: 8,
    name: 'Eva Martinez',
    headline: 'Frontend Developer | Web Designer',
    metric: 3.68,
    programme: 'B.Sc Software Engineering',
    isCurrentUser: false,
    previousRank: 9,
  },
];

const MOCK_PROGRAMMES = [
  { id: 'cs', name: 'Bachelor of Science in Computer Science' },
  { id: 'se', name: 'Bachelor of Science in Software Engineering' },
  { id: 'comm', name: 'Bachelor of Commerce' },
];

export default function LeaderboardDemoPage() {
  const [leaderboardType, setLeaderboardType] = useState<LeaderboardType>('cumulative');
  const [selectedProgramme, setSelectedProgramme] = useState<string | 'all'>('all');
  const [isLoading, setIsLoading] = useState(false);

  const currentUserId = '4';
  const currentUser = MOCK_STUDENTS.find(s => s.isCurrentUser);

  const metricLabel =
    leaderboardType === 'cumulative'
      ? 'Cumulative Average'
      : leaderboardType === 'connections'
        ? 'Connections'
        : 'Endorsements';

  const metricIcon =
    leaderboardType === 'cumulative'
      ? '📊'
      : leaderboardType === 'connections'
        ? '🤝'
        : '⭐';

  // Simulate API delay
  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => setIsLoading(false), 500);
    return () => clearTimeout(timer);
  }, [leaderboardType, selectedProgramme]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-40">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            🏆 Student Leaderboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            See how you rank among your peers across all metrics
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        {/* Controls Section */}
        <div className="mb-8 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Type Selector */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Metric Type
              </label>
              <LeaderboardTypeSelector
                activeType={leaderboardType}
                onTypeChange={setLeaderboardType}
                disabled={isLoading}
              />
            </div>

            {/* Programme Filter */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Filter by Programme
              </label>
              <LeaderboardProgrammeFilter
                programmes={MOCK_PROGRAMMES}
                selectedProgramme={selectedProgramme}
                onProgrammeChange={setSelectedProgramme}
                isLoading={isLoading}
              />
            </div>
          </div>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Sidebar: User's Current Rank */}
          <div className="lg:col-span-1">
            {currentUser && (
              <StudentRankBadge
                currentRank={currentUser.rank}
                totalParticipants={MOCK_STUDENTS.length}
                metricValue={currentUser.metric}
                previousRank={currentUser.previousRank}
                metricLabel={metricLabel}
                programme={currentUser.programme}
              />
            )}
          </div>

          {/* Main: Full Leaderboard Table */}
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                Full Rankings
              </h2>
              <LeaderboardTable
                data={MOCK_STUDENTS}
                currentUserId={currentUserId}
                metricLabel={metricLabel}
                isLoading={isLoading}
                itemsPerPage={5}
                onRowClick={(userId) => {
                  console.log('Navigate to profile:', userId);
                  // In real app: router.push(`/students/${userId}`)
                }}
              />
            </div>
          </div>
        </div>

        {/* Alternative: Card View Section */}
        <div className="mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              Top Performers (Card View)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {MOCK_STUDENTS.slice(0, 6).map((student) => (
                <LeaderboardCard
                  key={student.id}
                  rank={student.rank}
                  name={student.name}
                  headline={student.headline}
                  metric={student.metric}
                  programme={student.programme}
                  isCurrentUser={student.isCurrentUser}
                  previousRank={student.previousRank}
                  metricLabel={metricLabel}
                  onViewProfile={() => {
                    console.log('View profile:', student.id);
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Metric Summary Cards */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Metric Overview
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Cumulative Average Metric Card */}
            <LeaderboardMetricCard
              metricLabel="Cumulative Average (C.A)"
              metricIcon={<div className="text-2xl">📊</div>}
              topThree={MOCK_STUDENTS.slice(0, 3).map((s) => ({
                rank: s.rank,
                name: s.name,
                metric: s.metric,
              }))}
              userRank={currentUser?.rank || 0}
              userMetricValue={currentUser?.metric || 0}
              onViewFullLeaderboard={() => {
                console.log('View full C.A leaderboard');
                setLeaderboardType('cumulative');
              }}
              isLoading={isLoading}
            />

            {/* Connections Metric Card */}
            <LeaderboardMetricCard
              metricLabel="Connections"
              metricIcon={<div className="text-2xl">🤝</div>}
              topThree={[
                { rank: 1, name: 'Jane Smith', metric: 234 },
                { rank: 2, name: 'John Doe', metric: 189 },
                { rank: 3, name: 'Alice Johnson', metric: 156 },
              ]}
              userRank={4}
              userMetricValue={142}
              onViewFullLeaderboard={() => {
                console.log('View full Connections leaderboard');
                setLeaderboardType('connections');
              }}
              isLoading={isLoading}
            />

            {/* Endorsements Metric Card */}
            <LeaderboardMetricCard
              metricLabel="Endorsements"
              metricIcon={<div className="text-2xl">⭐</div>}
              topThree={[
                { rank: 1, name: 'Jane Smith', metric: 87 },
                { rank: 2, name: 'John Doe', metric: 76 },
                { rank: 3, name: 'Alice Johnson', metric: 64 },
              ]}
              userRank={4}
              userMetricValue={58}
              onViewFullLeaderboard={() => {
                console.log('View full Endorsements leaderboard');
                setLeaderboardType('endorsements');
              }}
              isLoading={isLoading}
            />
          </div>
        </div>

        {/* Footer Info */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-900 rounded-xl p-6 text-center">
          <p className="text-sm text-blue-900 dark:text-blue-300">
            💡 <strong>Pro Tip:</strong> Increase your rank by improving your cumulative average,
            making more connections, and earning endorsements from peers.
          </p>
        </div>
      </div>
    </div>
  );
}
