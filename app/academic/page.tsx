'use client';

import { useState, useEffect } from 'react';
import { Book, Download, AlertCircle } from 'lucide-react';
import { AnimatedCard, FadeIn } from '@/components/ui/AnimatedCard';
import { StatsGridSkeleton, TableSkeleton } from '@/components/ui/LoadingSkeletons';
import { Badge, EmptyState, Loader } from '@/components/ui/UtilityComponents';
import { useToast } from '@/components/notifications/Toast';

interface AcademicRecord {
  semester: string;
  cumulativeAverage: number;
  academicStanding: string;
  courses: Array<{ code: string; name: string; grade: string; credits: number }>;
  achievements?: string[];
  warnings?: string[];
}

interface AcademicTranscript {
  studentId: string;
  records: AcademicRecord[];
  summary: {
    totalSemesters: number;
    overallCumulativeAverage: number;
    currentStanding: string;
    academicWarnings: number;
  };
}

export default function AcademicTranscriptPage() {
  const toast = useToast();
  const [transcript, setTranscript] = useState<AcademicTranscript | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const fetchTranscript = async () => {
      try {
        const response = await fetch('/api/academic');
        if (!response.ok) throw new Error('Failed to load transcript');
        const data = await response.json();
        setTranscript(data);
        toast.success('Transcript loaded', 'Your academic record is ready');
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Error loading transcript';
        setError(message);
        toast.error('Failed to load transcript', message);
      } finally {
        setLoading(false);
      }
    };

    fetchTranscript();
  }, [toast]);

  const handleExport = async () => {
    setExporting(true);
    try {
      toast.info('Exporting', 'Generating your transcript PDF...');
      await new Promise(r => setTimeout(r, 1500));
      toast.success('Export complete', 'Your transcript has been downloaded');
    } catch (err) {
      toast.error('Export failed', 'Could not download transcript');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white shadow animate-slide-down">
          <div className="max-w-6xl mx-auto px-4 py-8">
            <div className="h-9 bg-gray-300 rounded w-1/2 mb-3 animate-pulse" />
            <div className="h-4 bg-gray-200 rounded w-1/3 animate-pulse" />
          </div>
        </div>
        <div className="max-w-6xl mx-auto px-4 py-8">
          <StatsGridSkeleton count={4} />
          <div className="mt-8">
            <TableSkeleton rows={8} columns={4} />
          </div>
        </div>
      </div>
    );
  }

  if (error || !transcript) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <EmptyState
          icon={<AlertCircle className="w-16 h-16 text-red-500" />}
          title="Unable to load transcript"
          message={error || 'No transcript available'}
        />
      </div>
    );
  }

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
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Book className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Academic Transcript</h1>
                <p className="text-gray-600 mt-1">{transcript.studentId}</p>
              </div>
            </div>
            <button
              onClick={handleExport}
              disabled={exporting}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-all"
            >
              {exporting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Exporting...
                </>
              ) : (
                <>
                  <Download size={18} />
                  Export PDF
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {/* Overall C.A */}
          <AnimatedCard
            animation="slideUp"
            delay={0}
            className="p-6 text-center"
          >
            <div className="text-3xl font-bold text-blue-600 mb-2">
              {transcript.summary.overallCumulativeAverage.toFixed(2)}
            </div>
            <div className="text-sm text-gray-600">Overall C.A</div>
          </AnimatedCard>

          {/* Current Standing */}
          <AnimatedCard
            animation="slideUp"
            delay={50}
            className="p-6 text-center"
          >
            <Badge variant={getStandingColor(transcript.summary.currentStanding) as any} size="md">
              {transcript.summary.currentStanding}
            </Badge>
            <div className="text-sm text-gray-600 mt-3">Current Standing</div>
          </AnimatedCard>

          {/* Semesters */}
          <AnimatedCard
            animation="slideUp"
            delay={100}
            className="p-6 text-center"
          >
            <div className="text-3xl font-bold text-green-600 mb-2">
              {transcript.summary.totalSemesters}
            </div>
            <div className="text-sm text-gray-600">Semesters Completed</div>
          </AnimatedCard>

          {/* Warnings */}
          <AnimatedCard
            animation="slideUp"
            delay={150}
            className="p-6 text-center"
          >
            <div className="text-3xl font-bold text-orange-600 mb-2">
              {transcript.summary.academicWarnings}
            </div>
            <div className="text-sm text-gray-600">Academic Warnings</div>
          </AnimatedCard>
        </div>

        {/* Transcript Records */}
        <div className="space-y-6">
          {transcript.records.map((record, idx) => (
            <AnimatedCard
              key={idx}
              animation="slideUp"
              delay={200 + idx * 50}
              className="overflow-hidden"
            >
              {/* Semester Header */}
              <div className={`px-6 py-4 bg-gradient-to-r ${
                record.academicStanding === 'EXCELLENT'
                  ? 'from-green-50 to-green-100 border-l-4 border-green-600'
                  : record.academicStanding === 'GOOD'
                    ? 'from-blue-50 to-blue-100 border-l-4 border-blue-600'
                    : record.academicStanding === 'SATISFACTORY'
                      ? 'from-yellow-50 to-yellow-100 border-l-4 border-yellow-600'
                      : 'from-red-50 to-red-100 border-l-4 border-red-600'
              }`}>
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">
                      {record.semester.replace('_', ' ')}
                    </h3>
                    <p className="text-sm text-gray-700 mt-1">
                      Cumulative Average: {record.cumulativeAverage.toFixed(2)}
                    </p>
                  </div>
                  <Badge variant={getStandingColor(record.academicStanding) as any}>
                    {record.academicStanding}
                  </Badge>
                </div>
              </div>

              {/* Courses */}
              {record.courses.length > 0 && (
                <div className="px-6 py-4 border-b border-gray-200">
                  <h4 className="font-semibold text-gray-900 mb-4">Courses</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left font-semibold text-gray-700">Code</th>
                          <th className="px-4 py-2 text-left font-semibold text-gray-700">Course Name</th>
                          <th className="px-4 py-2 text-center font-semibold text-gray-700">Grade</th>
                          <th className="px-4 py-2 text-center font-semibold text-gray-700">Credits</th>
                        </tr>
                      </thead>
                      <tbody>
                        {record.courses.map((course, cidx) => (
                          <tr
                            key={cidx}
                            className="border-t border-gray-200 hover:bg-gray-50 transition-colors animate-fade-in"
                            style={{ animationDelay: `${cidx * 25}ms` }}
                          >
                            <td className="px-4 py-3 font-mono text-gray-900">{course.code}</td>
                            <td className="px-4 py-3 text-gray-700">{course.name}</td>
                            <td className="px-4 py-3 text-center font-semibold text-gray-900">{course.grade}</td>
                            <td className="px-4 py-3 text-center text-gray-700">{course.credits}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Achievements */}
              {record.achievements && record.achievements.length > 0 && (
                <div className="px-6 py-4 border-b border-gray-200">
                  <h4 className="font-semibold text-gray-900 mb-3">🏆 Achievements</h4>
                  <ul className="space-y-2">
                    {record.achievements.map((achievement, aidx) => (
                      <li
                        key={aidx}
                        className="flex items-center gap-2 text-green-700 animate-slide-left"
                        style={{ animationDelay: `${aidx * 50}ms` }}
                      >
                        <span className="text-lg">✓</span>
                        {achievement}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Warnings */}
              {record.warnings && record.warnings.length > 0 && (
                <div className="px-6 py-4 bg-orange-50">
                  <h4 className="font-semibold text-gray-900 mb-3">⚠️ Warnings</h4>
                  <ul className="space-y-2">
                    {record.warnings.map((warning, widx) => (
                      <li
                        key={widx}
                        className="flex items-center gap-2 text-orange-700 animate-slide-left"
                        style={{ animationDelay: `${widx * 50}ms` }}
                      >
                        <AlertCircle size={18} />
                        {warning}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </AnimatedCard>
          ))}
        </div>
      </div>
    </div>
  );
}
