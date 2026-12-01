'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface LeaderboardStudent {
  rank: number;
  studentId: string;
  'professionalProfile.headline': string;
  'academicInfo.cumulativeAverage': number;
  'academicInfo.academicStanding': string;
  'statistics.connectionsCount': number;
  'statistics.endorsementsReceived': number;
}

type LeaderboardType = 'cumulative_average' | 'connections' | 'endorsements';

export default function LeaderboardPage() {
  const [type, setType] = useState<LeaderboardType>('cumulative_average');
  const [students, setStudents] = useState<LeaderboardStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [userRank, setUserRank] = useState(0);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/leaderboards?type=${type}&limit=50`);
        if (!response.ok) throw new Error('Failed to fetch leaderboard');

        const data = await response.json();
        setStudents(data.leaderboard);
        setUserRank(data.currentUserRank);
      } catch (err) {
        console.error('Error fetching leaderboard:', err);
        setStudents([]);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [type]);

  const getMetricValue = (student: LeaderboardStudent) => {
    switch (type) {
      case 'cumulative_average':
        return student['academicInfo.cumulativeAverage']?.toFixed(2) || 'N/A';
      case 'connections':
        return student['statistics.connectionsCount'] || 0;
      case 'endorsements':
        return student['statistics.endorsementsReceived'] || 0;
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
    }
  };

  const getRankBadgeColor = (rank: number) => {
    if (rank === 1) return 'bg-yellow-400 text-yellow-900';
    if (rank === 2) return 'bg-gray-300 text-gray-900';
    if (rank === 3) return 'bg-orange-400 text-orange-900';
    return 'bg-gray-100 text-gray-900';
  };

  const getStandingColor = (standing: string) => {
    switch (standing) {
      case 'EXCELLENT':
        return 'text-green-600';
      case 'GOOD':
        return 'text-blue-600';
      case 'SATISFACTORY':
        return 'text-yellow-600';
      case 'AT_RISK':
        return 'text-orange-600';
      case 'PROBATION':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Student Leaderboards</h1>

          {/* Type Selector */}
          <div className="flex gap-4">
            {(['cumulative_average', 'connections', 'endorsements'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
                  type === t
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-900 hover:bg-gray-300'
                }`}
              >
                {t === 'cumulative_average'
                  ? 'Academic Performance'
                  : t === 'connections'
                    ? 'Most Connected'
                    : 'Most Endorsed'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Your Rank Card */}
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-blue-900 font-semibold">Your Rank</p>
              <p className="text-3xl font-bold text-blue-600">#{userRank}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-blue-900">Keep improving to climb the ranks!</p>
            </div>
          </div>
        </div>
      </div>

      {/* Leaderboard Table */}
      <div className="max-w-6xl mx-auto px-4 pb-12">
        {loading ? (
          <div className="flex justify-center items-center min-h-96">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-blue-500"></div>
          </div>
        ) : students.length > 0 ? (
          <div className="bg-white rounded-lg shadow overflow-hidden">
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
                {students.map((student) => (
                  <tr key={student.studentId} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center justify-center w-10 h-10 rounded-full font-bold ${getRankBadgeColor(student.rank)}`}>
                        {student.rank}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                          {student.studentId.charAt(0)}
                        </div>
                        <span className="font-semibold text-gray-900">{student.studentId}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{student['professionalProfile.headline']}</td>
                    {type === 'cumulative_average' && (
                      <td className="px-6 py-4">
                        <span className={`text-sm font-semibold ${getStandingColor(student['academicInfo.academicStanding'])}`}>
                          {student['academicInfo.academicStanding']}
                        </span>
                      </td>
                    )}
                    <td className="px-6 py-4 text-right">
                      <span className="text-lg font-bold text-blue-600">{getMetricValue(student)}</span>
                    </td>
                    <td className="px-6 py-4">
                      <Link
                        href={`/students/${student.studentId}`}
                        className="text-blue-600 hover:text-blue-800 font-semibold text-sm"
                      >
                        View Profile
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <p className="text-gray-600">No data available for this leaderboard</p>
          </div>
        )}
      </div>
    </div>
  );
}
