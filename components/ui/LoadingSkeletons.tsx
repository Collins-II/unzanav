'use client';

export function ProfileSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50 animate-pulse">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-20 h-20 bg-gray-300 rounded-full" />
                <div className="flex-1">
                  <div className="h-8 bg-gray-300 rounded w-1/3 mb-2" />
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                </div>
              </div>
              <div className="h-6 bg-gray-300 rounded w-1/4 mt-4" />
            </div>
            <div className="h-10 bg-gray-300 rounded w-32" />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid grid-cols-3 gap-6">
          {/* Sidebar */}
          <div className="col-span-1">
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <div className="h-5 bg-gray-300 rounded w-1/2 mb-4" />
              <div className="space-y-3">
                <div className="h-8 bg-gray-300 rounded" />
                <div className="h-8 bg-gray-300 rounded" />
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="col-span-2 space-y-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-lg shadow p-6">
                <div className="h-5 bg-gray-300 rounded w-1/4 mb-4" />
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-full" />
                  <div className="h-4 bg-gray-200 rounded w-5/6" />
                  <div className="h-4 bg-gray-200 rounded w-4/5" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function StudentCardSkeleton() {
  return (
    <div className="bg-white rounded-lg shadow p-6 animate-pulse">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="h-6 bg-gray-300 rounded w-1/2 mb-2" />
          <div className="h-4 bg-gray-200 rounded w-2/3" />
        </div>
        <div className="w-12 h-12 bg-gray-300 rounded-full" />
      </div>

      <div className="mb-4">
        <div className="h-5 bg-gray-300 rounded w-1/3" />
      </div>

      <div className="mb-4">
        <div className="h-4 bg-gray-200 rounded w-12 mb-2" />
        <div className="flex gap-1">
          <div className="h-6 bg-gray-200 rounded w-16" />
          <div className="h-6 bg-gray-200 rounded w-16" />
          <div className="h-6 bg-gray-200 rounded w-16" />
        </div>
      </div>

      <div className="flex gap-4 mb-4">
        <div className="flex-1 h-8 bg-gray-300 rounded" />
        <div className="flex-1 h-8 bg-gray-300 rounded" />
      </div>

      <div className="h-10 bg-gray-300 rounded" />
    </div>
  );
}

export function StudentGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
      {Array.from({ length: count }).map((_, i) => (
        <StudentCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function TableRowSkeleton({ columns = 6 }: { columns?: number }) {
  return (
    <tr className="border-t border-gray-200 animate-pulse">
      {Array.from({ length: columns }).map((_, i) => (
        <td key={i} className="px-6 py-4">
          <div className="h-4 bg-gray-300 rounded w-3/4" />
        </td>
      ))}
    </tr>
  );
}

export function TableSkeleton({ rows = 10, columns = 6 }: { rows?: number; columns?: number }) {
  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <table className="w-full">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            {Array.from({ length: columns }).map((_, i) => (
              <th key={i} className="px-6 py-3">
                <div className="h-4 bg-gray-300 rounded w-2/3 animate-pulse" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {Array.from({ length: rows }).map((_, i) => (
            <TableRowSkeleton key={i} columns={columns} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StatsCardSkeleton() {
  return (
    <div className="bg-white rounded-lg shadow p-6 animate-pulse">
      <div className="h-8 bg-gray-300 rounded w-1/3 mb-2" />
      <div className="h-4 bg-gray-200 rounded w-1/2" />
    </div>
  );
}

export function StatsGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {Array.from({ length: count }).map((_, i) => (
        <StatsCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function PageHeaderSkeleton() {
  return (
    <div className="bg-white shadow animate-pulse">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-6">
          <div className="h-9 bg-gray-300 rounded w-1/2 mb-3" />
          <div className="h-4 bg-gray-200 rounded w-1/3" />
        </div>
        <div className="flex gap-2">
          <div className="h-10 bg-gray-300 rounded w-32" />
          <div className="h-10 bg-gray-300 rounded w-32" />
          <div className="h-10 bg-gray-300 rounded w-32" />
        </div>
      </div>
    </div>
  );
}
