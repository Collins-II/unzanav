'use client';

import { useState, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { SearchIcon, Filter } from 'lucide-react';
import { AnimatedCard, AnimatedList, AnimatedButton } from '@/components/ui/AnimatedCard';
import { StudentGridSkeleton, PageHeaderSkeleton } from '@/components/ui/LoadingSkeletons';
import { Pagination, EmptyState, Badge } from '@/components/ui/UtilityComponents';
import { useToast } from '@/components/notifications/Toast';

interface StudentProfile {
  studentId: string;
  professionalProfile: {
    headline: string;
    bio?: string;
  };
  academicInfo?: {
    cumulativeAverage?: number;
    academicStanding?: string;
  };
  skills: Array<{ name: string }>;
  statistics: {
    connectionsCount: number;
    endorsementsReceived: number;
  };
}

export default function StudentsPage() {
  const toast = useToast();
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
        toast.error('Search failed', 'Could not load students. Please try again.');
        setResults([]);
      } finally {
        setLoading(false);
      }
    },
    [query, skills, academicStanding, toast]
  );

  useEffect(() => {
    search(0);
  }, [query, skills, academicStanding]);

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

  if (loading && results.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <PageHeaderSkeleton />
        <div className="max-w-6xl mx-auto px-4 py-8">
          <StudentGridSkeleton count={6} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow animate-slide-down">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Discover Students</h1>

          {/* Search & Filters */}
          <div className="space-y-4">
            {/* Main Search */}
            <div className="relative animate-fade-in" style={{ animationDelay: '100ms' }}>
              <SearchIcon className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name, skills, or headline..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>

            {/* Filter Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in" style={{ animationDelay: '150ms' }}>
              <input
                type="text"
                placeholder="Filter by skills (comma-separated)"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />

              <select
                value={academicStanding}
                onChange={(e) => setAcademicStanding(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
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
        {results.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {results.map((student, idx) => (
                <AnimatedCard
                  key={student.studentId}
                  animation="slideUp"
                  delay={idx * 50}
                  hover
                  className="p-6 flex flex-col"
                >
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <Link href={`/students/${student.studentId}`}>
                        <h3 className="text-lg font-bold text-gray-900 hover:text-blue-600 transition-colors">
                          {student.studentId}
                        </h3>
                      </Link>
                      <p className="text-sm text-gray-600">{student.professionalProfile.headline}</p>
                    </div>
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">
                      {student.studentId.charAt(0)}
                    </div>
                  </div>

                  {/* Academic Standing */}
                  {typeof student.academicInfo?.cumulativeAverage === 'number' && (
                    <div className="mb-4">
                      <Badge variant={getStandingColor(student.academicInfo.academicStanding ?? '') as any}>
                        C.A: {student.academicInfo.cumulativeAverage.toFixed(2)} -{' '}
                        {student.academicInfo.academicStanding ?? 'N/A'}
                      </Badge>
                    </div>
                  )}

                  {/* Skills */}
                  {student.skills.length > 0 && (
                    <div className="mb-4">
                      <div className="text-xs font-semibold text-gray-700 mb-2">Skills</div>
                      <div className="flex flex-wrap gap-1">
                        {student.skills.slice(0, 3).map((skill, idx) => (
                          <span key={idx} className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                            {skill.name}
                          </span>
                        ))}
                        {student.skills.length > 3 && (
                          <span className="text-xs text-gray-500">+{student.skills.length - 3}</span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Stats */}
                  <div className="flex gap-4 mb-4 text-sm text-gray-600 mt-auto">
                    <div className="animate-fade-in">
                      <div className="font-semibold text-gray-900">
                        {student.statistics.connectionsCount}
                      </div>
                      <div className="text-xs">Connections</div>
                    </div>
                    <div className="animate-fade-in" style={{ animationDelay: '50ms' }}>
                      <div className="font-semibold text-gray-900">
                        {student.statistics.endorsementsReceived}
                      </div>
                      <div className="text-xs">Endorsements</div>
                    </div>
                  </div>

                  {/* Actions */}
                  <Link
                    href={`/students/${student.studentId}`}
                    className="w-full block text-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                  >
                    View Profile
                  </Link>
                </AnimatedCard>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={(page) => search(page)}
                loading={loading}
              />
            )}
          </>
        ) : (
          <EmptyState
            icon={<Filter className="w-16 h-16" />}
            title="No students found"
            message="Try adjusting your search filters or keywords"
            action={{
              label: 'Clear filters',
              onClick: () => {
                setQuery('');
                setSkills('');
                setAcademicStanding('');
              },
            }}
          />
        )}
      </div>
    </div>
  );
}
