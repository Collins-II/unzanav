'use client';

import { useState, useCallback, useEffect } from 'react';
import Link from 'next/link';

interface StudentProfile {
  studentId: string;
  professionalProfile: {
    headline: string;
    bio?: string;
  };
  academicInfo: {
    cumulativeAverage: number;
    academicStanding: string;
  };
  skills: string[];
  statistics: {
    connectionsCount: number;
    endorsementsReceived: number;
  };
}

export default function StudentsPage() {
  const [query, setQuery] = useState('');
  const [skills, setSkills] = useState('');
  const [academicStanding, setAcademicStanding] = useState('');
  const [results, setResults] = useState<StudentProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const search = useCallback(
    async (page = 0) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query) params.append('q', query);
        if (skills) params.append('skills', skills);
        if (academicStanding) params.append('academicStanding', academicStanding);
        params.append('page', page.toString());
        params.append('limit', '20');

        const response = await fetch(`/api/students/search?${params}`);
        if (!response.ok) throw new Error('Search failed');

        const data = await response.json();
        setResults(data.profiles);
        setCurrentPage(data.pagination.page);
        setTotalPages(data.pagination.pages);
      } catch (err) {
        console.error('Search error:', err);
        setResults([]);
      } finally {
        setLoading(false);
      }
    },
    [query, skills, academicStanding]
  );

  useEffect(() => {
    search(0);
  }, [query, skills, academicStanding]);

  const getStandingColor = (standing: string) => {
    switch (standing) {
      case 'EXCELLENT':
        return 'bg-green-100 text-green-800';
      case 'GOOD':
        return 'bg-blue-100 text-blue-800';
      case 'SATISFACTORY':
        return 'bg-yellow-100 text-yellow-800';
      case 'AT_RISK':
        return 'bg-orange-100 text-orange-800';
      case 'PROBATION':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Discover Students</h1>

          {/* Search & Filters */}
          <div className="space-y-4">
            {/* Main Search */}
            <input
              type="text"
              placeholder="Search by name, skills, or headline..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />

            {/* Filter Row */}
            <div className="grid grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Filter by skills (comma-separated)"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />

              <select
                value={academicStanding}
                onChange={(e) => setAcademicStanding(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Academic Standing</option>
                <option value="EXCELLENT">Excellent (3.7+)</option>
                <option value="GOOD">Good (3.3-3.69)</option>
                <option value="SATISFACTORY">Satisfactory (2.8-3.29)</option>
                <option value="AT_RISK">At Risk (2.0-2.79)</option>
                <option value="PROBATION">Probation (&lt; 2.0)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        {loading ? (
          <div className="flex justify-center items-center min-h-96">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-blue-500"></div>
          </div>
        ) : results.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {results.map((student) => (
                <div key={student.studentId} className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow">
                  <div className="p-6">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <Link href={`/students/${student.studentId}`}>
                          <h3 className="text-lg font-bold text-gray-900 hover:text-blue-600">{student.studentId}</h3>
                        </Link>
                        <p className="text-sm text-gray-600">{student.professionalProfile.headline}</p>
                      </div>
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                        {student.studentId.charAt(0)}
                      </div>
                    </div>

                    {/* Academic Standing */}
                    <div className="mb-4">
                      <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getStandingColor(student.academicInfo.academicStanding)}`}>
                        C.A: {student.academicInfo.cumulativeAverage.toFixed(2)} - {student.academicInfo.academicStanding}
                      </span>
                    </div>

                    {/* Skills */}
                    {student.skills.length > 0 && (
                      <div className="mb-4">
                        <div className="text-xs font-semibold text-gray-700 mb-2">Skills</div>
                        <div className="flex flex-wrap gap-1">
                          {student.skills.slice(0, 3).map((skill, idx) => (
                            <span key={idx} className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                              {skill}
                            </span>
                          ))}
                          {student.skills.length > 3 && <span className="text-xs text-gray-500">+{student.skills.length - 3}</span>}
                        </div>
                      </div>
                    )}

                    {/* Stats */}
                    <div className="flex gap-4 mb-4 text-sm text-gray-600">
                      <div>
                        <div className="font-semibold text-gray-900">{student.statistics.connectionsCount}</div>
                        <div className="text-xs">Connections</div>
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900">{student.statistics.endorsementsReceived}</div>
                        <div className="text-xs">Endorsements</div>
                      </div>
                    </div>

                    {/* Actions */}
                    <Link
                      href={`/students/${student.studentId}`}
                      className="w-full block text-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      View Profile
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center gap-2">
                <button
                  onClick={() => search(Math.max(0, currentPage - 1))}
                  disabled={currentPage === 0}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="px-4 py-2">
                  Page {currentPage + 1} of {totalPages}
                </span>
                <button
                  onClick={() => search(Math.min(totalPages - 1, currentPage + 1))}
                  disabled={currentPage === totalPages - 1}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-600">No students found. Try adjusting your filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}
