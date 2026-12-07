import React, { useState } from 'react';
import PropTypes from 'prop-types';

interface Course {
  code: string;
  name: string;
  grade: string;
  credits: number;
  status: 'completed' | 'in_progress' | 'failed';
}

interface Semester {
  id: string;
  name: string;
  year: number;
  ca: number;
  gpa: number;
  courses: Course[];
}

interface Achievement {
  id: string;
  title: string;
  date: string;
}

interface Warning {
  id: string;
  type: 'low_performance' | 'missing_prerequisite' | 'course_failure';
  message: string;
  date: string;
}

interface AcademicTranscriptProps {
  studentId: string;
  studentName: string;
  semesters: Semester[];
  achievements: Achievement[];
  warnings: Warning[];
  cumulativeGPA: number;
  cumulativeCA: number;
  currentStanding: string;
  isVisible: boolean;
  isLoading?: boolean;
}

export const AcademicTranscript: React.FC<AcademicTranscriptProps> = ({
  studentName,
  semesters,
  achievements,
  warnings,
  cumulativeGPA,
  cumulativeCA,
  currentStanding,
  isVisible,
  isLoading = false,
}) => {
  const [expandedSemester, setExpandedSemester] = useState<string | null>(null);

  if (!isVisible) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <p className="text-gray-600 text-center">Access denied. Only the student or admin can view this transcript.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6 animate-pulse">
        <div className="h-6 bg-gray-300 rounded w-1/2 mb-4" />
        <div className="space-y-3">
          <div className="h-4 bg-gray-300 rounded w-full" />
          <div className="h-4 bg-gray-300 rounded w-full" />
          <div className="h-4 bg-gray-300 rounded w-3/4" />
        </div>
      </div>
    );
  }

  const getGradeColor = (status: string): string => {
    switch (status) {
      case 'completed': return 'text-green-700';
      case 'in_progress': return 'text-emerald-700';
      case 'failed': return 'text-red-700';
      default: return 'text-gray-700';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Academic Transcript - {studentName}</h2>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 p-4 bg-gradient-to-r from-emerald-50 to-emerald-50 rounded-lg">
        <div>
          <div className="text-sm text-gray-600">Cumulative GPA</div>
          <div className="text-2xl font-bold text-emerald-600">{cumulativeGPA.toFixed(2)}</div>
        </div>
        <div>
          <div className="text-sm text-gray-600">Cumulative C.A</div>
          <div className="text-2xl font-bold text-emerald-600">{cumulativeCA.toFixed(2)}</div>
        </div>
        <div>
          <div className="text-sm text-gray-600">Current Standing</div>
          <div className="text-2xl font-bold text-green-600">{currentStanding}</div>
        </div>
        <div>
          <div className="text-sm text-gray-600">Total Semesters</div>
          <div className="text-2xl font-bold text-emerald-600">{semesters.length}</div>
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <h3 className="font-semibold text-red-900 mb-3">⚠️ Academic Warnings</h3>
          <div className="space-y-2">
            {warnings.map((warning) => (
              <div key={warning.id} className="flex items-start gap-2">
                <span className="text-red-600 font-bold mt-1">•</span>
                <div>
                  <p className="text-sm text-red-800">{warning.message}</p>
                  <p className="text-xs text-red-600">{new Date(warning.date).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Semester Performance</h3>
        <div className="space-y-3">
          {semesters.map((semester) => (
            <div key={semester.id} className="border border-gray-200 rounded-lg">
              <button
                onClick={() => setExpandedSemester(expandedSemester === semester.id ? null : semester.id)}
                className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
              >
                <div className="flex-1 text-left">
                  <h4 className="font-semibold text-gray-900">{semester.name} {semester.year}</h4>
                  <p className="text-sm text-gray-600">C.A: {semester.ca.toFixed(2)} | GPA: {semester.gpa.toFixed(2)}</p>
                </div>
                <span className="text-gray-500 ml-2">{expandedSemester === semester.id ? '▼' : '▶'}</span>
              </button>

              {expandedSemester === semester.id && (
                <div className="p-4 border-t border-gray-200 bg-gray-50">
                  <div className="space-y-2">
                    {semester.courses.map((course) => (
                      <div key={course.code} className="flex justify-between items-center py-2 px-3 bg-white rounded">
                        <div>
                          <p className="font-medium text-sm text-gray-900">{course.code}: {course.name}</p>
                          <p className="text-xs text-gray-600">{course.credits} credits</p>
                        </div>
                        <span className={`font-bold text-sm ${getGradeColor(course.status)}`}>
                          {course.grade}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {achievements.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">🏆 Achievements</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {achievements.map((achievement) => (
              <div key={achievement.id} className="p-3 bg-green-50 border border-green-200 rounded-lg">
                <p className="font-medium text-sm text-green-900">{achievement.title}</p>
                <p className="text-xs text-green-700 mt-1">{new Date(achievement.date).toLocaleDateString()}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

AcademicTranscript.propTypes = {
  studentId: PropTypes.string.isRequired,
  studentName: PropTypes.string.isRequired,
  semesters: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
      year: PropTypes.number.isRequired,
      ca: PropTypes.number.isRequired,
      gpa: PropTypes.number.isRequired,
      courses: PropTypes.arrayOf(
        PropTypes.shape({
          code: PropTypes.string.isRequired,
          name: PropTypes.string.isRequired,
          grade: PropTypes.string.isRequired,
          credits: PropTypes.number.isRequired,
          status: PropTypes.oneOf(['completed', 'in_progress', 'failed']).isRequired,
        })
      ).isRequired,
    })
  ).isRequired,
  achievements: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      title: PropTypes.string.isRequired,
      date: PropTypes.string.isRequired,
    })
  ).isRequired,
  warnings: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      type: PropTypes.oneOf(['low_performance', 'missing_prerequisite', 'course_failure']).isRequired,
      message: PropTypes.string.isRequired,
      date: PropTypes.string.isRequired,
    })
  ).isRequired,
  cumulativeGPA: PropTypes.number.isRequired,
  cumulativeCA: PropTypes.number.isRequired,
  currentStanding: PropTypes.string.isRequired,
  isVisible: PropTypes.bool.isRequired,
  isLoading: PropTypes.bool,
};
