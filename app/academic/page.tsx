'use client';

import { useState, useEffect } from 'react';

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
  const [transcript, setTranscript] = useState<AcademicTranscript | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTranscript = async () => {
      try {
        const response = await fetch('/api/academic');
        if (!response.ok) throw new Error('Failed to load transcript');
        const data = await response.json();
        setTranscript(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error loading transcript');
      } finally {
        setLoading(false);
      }
    };

    fetchTranscript();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-blue-500"></div>
      </div>
    );
  }

  if (error || !transcript) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center">
        <div className="text-red-600 text-lg">{error || 'No transcript available'}</div>
      </div>
    );
  }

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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Academic Transcript</h1>
          <p className="text-gray-600">{transcript.studentId}</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-3xl font-bold text-blue-600">{transcript.summary.overallCumulativeAverage.toFixed(2)}</div>
            <div className="text-sm text-gray-600 mt-2">Overall C.A</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${getStandingColor(transcript.summary.currentStanding)}`}>
              {transcript.summary.currentStanding}
            </div>
            <div className="text-sm text-gray-600 mt-2">Current Standing</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-3xl font-bold text-green-600">{transcript.summary.totalSemesters}</div>
            <div className="text-sm text-gray-600 mt-2">Semesters Completed</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-3xl font-bold text-orange-600">{transcript.summary.academicWarnings}</div>
            <div className="text-sm text-gray-600 mt-2">Academic Warnings</div>
          </div>
        </div>

        {/* Transcript Records */}
        <div className="space-y-6">
          {transcript.records.map((record, idx) => (
            <div key={idx} className="bg-white rounded-lg shadow overflow-hidden">
              {/* Semester Header */}
              <div className={`px-6 py-4 ${getStandingColor(record.academicStanding)}`}>
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-bold">{record.semester.replace('_', ' ')}</h3>
                    <p className="text-sm opacity-90">Cumulative Average: {record.cumulativeAverage.toFixed(2)}</p>
                  </div>
                  <span className="text-lg font-bold">{record.academicStanding}</span>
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
                          <th className="px-4 py-2 text-left font-semibold text-gray-700">Course Code</th>
                          <th className="px-4 py-2 text-left font-semibold text-gray-700">Course Name</th>
                          <th className="px-4 py-2 text-center font-semibold text-gray-700">Grade</th>
                          <th className="px-4 py-2 text-center font-semibold text-gray-700">Credits</th>
                        </tr>
                      </thead>
                      <tbody>
                        {record.courses.map((course, cidx) => (
                          <tr key={cidx} className="border-t border-gray-200 hover:bg-gray-50">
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
                  <h4 className="font-semibold text-gray-900 mb-3">Achievements</h4>
                  <ul className="space-y-2">
                    {record.achievements.map((achievement, aidx) => (
                      <li key={aidx} className="flex items-center gap-2 text-green-700">
                        <span className="text-lg">✓</span>
                        {achievement}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Warnings */}
              {record.warnings && record.warnings.length > 0 && (
                <div className="px-6 py-4">
                  <h4 className="font-semibold text-gray-900 mb-3">Warnings</h4>
                  <ul className="space-y-2">
                    {record.warnings.map((warning, widx) => (
                      <li key={widx} className="flex items-center gap-2 text-orange-700">
                        <span className="text-lg">⚠</span>
                        {warning}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Export Button */}
        <div className="mt-8 flex justify-center">
          <button className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            Download Transcript (PDF)
          </button>
        </div>
      </div>
    </div>
  );
}
