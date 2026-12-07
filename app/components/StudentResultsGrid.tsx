'use client';

import React, { useState } from 'react';
import { ChevronRight, AlertCircle } from 'lucide-react';

interface StudentProfile {
  id: string;
  name: string;
  headline: string;
  programme: string;
  academicStanding: string;
  skills: string[];
  avatar?: string;
  bio?: string;
}

interface StudentResultsGridProps {
  results?: StudentProfile[];
  isLoading?: boolean;
  error?: string;
  totalResults?: number;
  currentPage?: number;
  itemsPerPage?: number;
  onPageChange?: (page: number) => void;
  onSelectStudent?: (studentId: string) => void;
}

const StudentProfileCard = React.memo<{
  student: StudentProfile;
  onSelect: (studentId: string) => void;
}>(({ student, onSelect }) => (
  <div
    onClick={() => onSelect(student.id)}
    className="border border-gray-200 rounded-lg p-4 hover:shadow-lg transition-shadow cursor-pointer bg-white hover:bg-gray-50"
  >
    <div className="flex items-start justify-between mb-3">
      <div className="flex-1">
        <h3 className="font-semibold text-gray-900 flex items-center gap-2">
          {student.name}
          <ChevronRight size={16} className="text-gray-400" />
        </h3>
        <p className="text-sm text-gray-600">{student.headline}</p>
      </div>
    </div>

    <div className="space-y-2 mb-3">
      <div className="text-xs">
        <span className="inline-block px-2 py-1 bg-emerald-50 text-emerald-700 rounded mr-2">
          {student.programme}
        </span>
        <span className="inline-block px-2 py-1 bg-green-50 text-green-700 rounded">
          {student.academicStanding}
        </span>
      </div>
    </div>

    {student.skills.length > 0 && (
      <div className="flex flex-wrap gap-1">
        {student.skills.slice(0, 3).map(skill => (
          <span
            key={skill}
            className="inline-block px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded"
          >
            {skill}
          </span>
        ))}
        {student.skills.length > 3 && (
          <span className="inline-block px-2 py-1 text-xs text-gray-500">
            +{student.skills.length - 3} more
          </span>
        )}
      </div>
    )}
  </div>
));

StudentProfileCard.displayName = 'StudentProfileCard';

const StudentResultsGrid = React.memo<StudentResultsGridProps>(({
  results = [],
  isLoading = false,
  error,
  totalResults = 0,
  currentPage = 1,
  itemsPerPage = 12,
  onPageChange,
  onSelectStudent = () => {}
}) => {
  const [internalPage, setInternalPage] = useState(currentPage);
  const page = currentPage ?? internalPage;
  const setPage = onPageChange ?? setInternalPage;

  const totalPages = Math.ceil(totalResults / itemsPerPage);

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 flex items-start gap-3">
        <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
        <div>
          <h3 className="font-semibold text-red-900">Error loading results</h3>
          <p className="text-red-800 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="animate-pulse rounded-lg bg-gray-200 h-40" />
        ))}
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="mx-auto text-gray-400 mb-4" size={48} />
        <h3 className="font-semibold text-gray-900 mb-2">No students found</h3>
        <p className="text-gray-600">Try adjusting your search filters or keywords</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-sm text-gray-600">
        Showing {results.length} of {totalResults} students
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {results.map(student => (
          <StudentProfileCard
            key={student.id}
            student={student}
            onSelect={onSelectStudent}
          />
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-4 mt-8">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page === 1}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Previous
          </button>

          <div className="flex gap-2">
            {[...Array(Math.min(5, totalPages))].map((_, i) => {
              let pageNum = i + 1;
              if (totalPages > 5 && page > 3) {
                pageNum = page - 2 + i;
              }
              if (pageNum <= totalPages) {
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`px-3 py-2 rounded-lg transition-colors ${
                      page === pageNum
                        ? 'bg-emerald-600 text-white'
                        : 'border border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              }
              return null;
            })}
          </div>

          <button
            onClick={() => setPage(Math.min(totalPages, page + 1))}
            disabled={page === totalPages}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
});

StudentResultsGrid.displayName = 'StudentResultsGrid';
export default StudentResultsGrid;
