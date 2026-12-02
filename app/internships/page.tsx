'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import InternshipMatches from '@/components/network/InternshipMatches';

interface Internship {
  _id: string;
  title: string;
  company: { name: string; logo: string; _id: string };
  location: string;
  remote: boolean;
  duration: string;
  salary?: number;
  requiredSkills: string[];
  industry: string;
  experienceLevel: string;
  applicationDeadline: string;
  applicationsCount: number;
}

export default function InternshipsPage() {
  const [internships, setInternships] = useState<Internship[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({
    search: '',
    industry: '',
    experienceLevel: '',
    remote: false,
  });

  useEffect(() => {
    fetchInternships();
  }, [page, filters]);

  async function fetchInternships() {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
        ...(filters.search && { search: filters.search }),
        ...(filters.industry && { industry: filters.industry }),
        ...(filters.experienceLevel && { experienceLevel: filters.experienceLevel }),
        ...(filters.remote && { remote: 'true' }),
      });

      const res = await fetch(`/api/internships?${params}`);
      const data = await res.json();

      if (data.success) {
        setInternships(data.data);
        setTotal(data.pagination.total);
      }
    } catch (error) {
      console.error('Error fetching internships:', error);
    } finally {
      setLoading(false);
    }
  }

  const industries = ['Technology', 'Finance', 'Healthcare', 'Marketing', 'Engineering'];
  const experienceLevels = ['fresher', 'junior', 'intermediate', 'senior'];

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold mb-8">Internship Opportunities</h1>
        <InternshipMatches />

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="md:col-span-2">
            <input
              type="text"
              placeholder="Search internships..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            value={filters.industry}
            onChange={(e) => setFilters({ ...filters, industry: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Industries</option>
            {industries.map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>

          <select
            value={filters.experienceLevel}
            onChange={(e) => setFilters({ ...filters, experienceLevel: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Levels</option>
            {experienceLevels.map((level) => (
              <option key={level} value={level}>
                {level.charAt(0).toUpperCase() + level.slice(1)}
              </option>
            ))}
          </select>

          <label className="flex items-center space-x-2 py-2">
            <input
              type="checkbox"
              checked={filters.remote}
              onChange={(e) => setFilters({ ...filters, remote: e.target.checked })}
              className="w-4 h-4"
            />
            <span>Remote Only</span>
          </label>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          </div>
        ) : internships.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <p>No internships found. Try adjusting your filters.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {internships.map((internship) => (
              <Link key={internship._id} href={`/internships/${internship._id}`}>
                <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow cursor-pointer">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900">{internship.title}</h3>
                      <p className="text-gray-600">{internship.company.name}</p>
                    </div>
                    <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                      {internship.duration}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-4 mb-4 text-sm text-gray-600">
                    <div>📍 {internship.location}</div>
                    {internship.remote && <div>🌐 Remote</div>}
                    {internship.salary && <div>💰 {internship.salary}</div>}
                  </div>

                  <div className="flex flex-wrap gap-2 mb-4">
                    {internship.requiredSkills.slice(0, 3).map((skill) => (
                      <span key={skill} className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                        {skill}
                      </span>
                    ))}
                    {internship.requiredSkills.length > 3 && (
                      <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                        +{internship.requiredSkills.length - 3}
                      </span>
                    )}
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-500">{internship.applicationsCount} applications</span>
                    <span className="text-blue-600 font-medium">View Details →</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {total > 20 && (
          <div className="mt-8 flex justify-center gap-4">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              Previous
            </button>
            <span className="px-4 py-2">Page {page} of {Math.ceil(total / 20)}</span>
            <button
              onClick={() => setPage(page + 1)}
              disabled={page >= Math.ceil(total / 20)}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
