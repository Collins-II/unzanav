'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Trophy, Zap } from 'lucide-react';
import { AnimatedCard, AnimatedButton } from '@/components/ui/AnimatedCard';
import { TableSkeleton } from '@/components/ui/LoadingSkeletons';
import { Badge, EmptyState } from '@/components/ui/UtilityComponents';
import { useToast } from '@/components/notifications/Toast';

interface LeaderboardStudent {
  rank: number;
  studentId: string;
  professionalProfile?: { headline?: string };
  academicInfo?: { cumulativeAverage?: number; academicStanding?: string };
  statistics?: { connectionsCount?: number; endorsementsReceived?: number };
  points?: number;
}

type LeaderboardType = 'cumulative_average' | 'connections' | 'endorsements' | 'points';

export default function LeaderboardPage() {
  const toast = useToast();
  const [type, setType] = useState<LeaderboardType>('cumulative_average');
  const [students, setStudents] = useState<LeaderboardStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [userRank, setUserRank] = useState<number | null>(null);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/leaderboards?type=${type}&limit=50`);
        if (!response.ok) throw new Error('Failed to fetch leaderboard');

        const data = await response.json();
        setStudents(data.leaderboard);
        setUserRank(data.currentUserRank);
        toast.info('Leaderboard updated', 'Showing ' + data.leaderboard.length + ' students');
      } catch (err) {
        console.error('Error fetching leaderboard:', err);
        toast.error('Failed to load leaderboard', 'Please try again later');
        setStudents([]);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [type, toast]);

  const getMetricValue = (student: LeaderboardStudent) => {
    switch (type) {
      case 'cumulative_average':
        return student.academicInfo?.cumulativeAverage?.toFixed(2) ?? 'N/A';
      case 'connections':
        return student.statistics?.connectionsCount ?? 0;
      case 'endorsements':
        return student.statistics?.endorsementsReceived ?? 0;
      case 'points':
        return student.points ?? 0;
    }
  };

  const getMetricLabel = () => {
    switch (type) {
      case 'cumulative_average':
        return 'C.A';
      case 'connections':
        return 'Connections';
      case 'endorsements':
        return 'Endorsements';
      case 'points':
        return 'Points';
    }
  };

  const getRankBadgeColor = (rank: number) => {
    if (rank === 1) return 'success';
    if (rank === 2) return 'primary';
    if (rank === 3) return 'warning';
    return 'info';
  };

  const getStandingColor = (standing: string) => {
    switch (standing) {
      case 'EXCELLENT':
        return 'success';
      case 'GOOD':
        return 'primary';
      case 'SATISFACTORY':
        return 'warning';
      case 'AT_RISK':
        return 'warning';
      case 'PROBATION':
        return 'error';
      default:
        return 'info';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow animate-slide-down">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center gap-3 mb-6">
            <Trophy className="w-8 h-8 text-yellow-500" />
            <h1 className="text-3xl font-bold text-gray-900">Student Leaderboards</h1>
          </div>

          {/* Type Selector */}
          <div className="flex gap-4 flex-wrap">
            {(['cumulative_average', 'connections', 'endorsements', 'points'] as const).map((t, idx) => (
              <AnimatedButton
                key={t}
                onClick={() => setType(t)}
                variant={type === t ? 'primary' : 'secondary'}
                size="md"
                style={{ animationDelay: `${idx * 50}ms` }}
                className="animate-fade-in"
              >
                {t === 'cumulative_average'
                  ? '🎓 Academic Performance'
                  : t === 'connections'
                    ? '🤝 Most Connected'
                    : t === 'endorsements'
                      ? '⭐ Most Endorsed'
                      : '🏆 Milestone Points'}
              </AnimatedButton>
            ))}
          </div>
        </div>
      </div>

      {/* Your Rank Card */}
      <div className="max-w-6xl mx-auto px-4 py-6">
        <AnimatedCard
          animation="slideUp"
          className="p-6 mb-8 bg-gradient-to-r from-blue-50 to-blue-100 border-l-4 border-blue-600"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-600 text-white rounded-lg">
                <Zap size={24} />
              </div>
              <div>
                <p className="text-sm text-blue-900 font-semibold">Your Rank</p>
                <p className="text-3xl font-bold text-blue-600">{userRank === null ? 'Not ranked' : `#${userRank}`}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-blue-900">Keep improving to climb the ranks!</p>
            </div>
          </div>
        </AnimatedCard>
      </div>

      {/* Leaderboard Table */}
      <div className="max-w-6xl mx-auto px-4 pb-12">
        {type === 'points' && <p className="mb-4 text-sm text-gray-600">Public profiles earn 20 points for each one-time milestone. Students with equal points share a rank.</p>}
        {loading ? (
          <TableSkeleton rows={10} columns={6} />
        ) : students.length > 0 ? (
          <AnimatedCard
            animation="slideUp"
            delay={100}
            className="overflow-hidden"
          >
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">Rank</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">Student</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">Headline</th>
                    {type === 'cumulative_average' && (
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">Academic Standing</th>
                    )}
                    <th className="px-6 py-3 text-right text-xs font-semibold text-gray-900">{getMetricLabel()}</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {students.map((student, idx) => (
                    <tr
                      key={student.studentId}
                      className="hover:bg-gray-50 transition-colors animate-slide-up"
                      style={{ animationDelay: `${idx * 25}ms` }}
                    >
                      <td className="px-6 py-4">
                        <Badge variant={getRankBadgeColor(student.rank) as any}>
                          #{student.rank}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                            {student.studentId.charAt(0)}
                          </div>
                          <span className="font-semibold text-gray-900">{student.studentId}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{student.professionalProfile?.headline}</td>
                      {type === 'cumulative_average' && (
                        <td className="px-6 py-4">
                          <Badge variant={getStandingColor(student.academicInfo?.academicStanding ?? '') as any}>
                            {student.academicInfo?.academicStanding ?? 'N/A'}
                          </Badge>
                        </td>
                      )}
                      <td className="px-6 py-4 text-right">
                        <span className="text-lg font-bold text-blue-600">{getMetricValue(student)}</span>
                      </td>
                      <td className="px-6 py-4">
                        <Link
                          href={`/students/${student.studentId}`}
                          className="text-blue-600 hover:text-blue-800 font-semibold text-sm transition-colors"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </AnimatedCard>
        ) : (
          <EmptyState
            icon={<Trophy className="w-16 h-16" />}
            title="No data available"
            message="Leaderboard data for this category is not yet available"
          />
        )}
      </div>
    </div>
  );
}
