'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Company {
  _id: string;
  name: string;
  logo: string;
  industry: string;
  location: string;
  size: string;
  averageRating: number;
  reviewsCount: number;
  followersCount: number;
}

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({ search: '', industry: '' });

  useEffect(() => {
    fetchCompanies();
  }, [page, filters]);

  async function fetchCompanies() {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
        ...(filters.search && { search: filters.search }),
        ...(filters.industry && { industry: filters.industry }),
      });

      const res = await fetch(`/api/companies?${params}`);
      const data = await res.json();

      if (data.success) {
        setCompanies(data.data);
        setTotal(data.pagination.total);
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  }

  const industries = ['Technology', 'Finance', 'Healthcare', 'Marketing', 'Engineering'];

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold mb-8">Companies</h1>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <input
            type="text"
            placeholder="Search companies..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg"
          />

          <select
            value={filters.industry}
            onChange={(e) => setFilters({ ...filters, industry: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg"
          >
            <option value="">All Industries</option>
            {industries.map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {companies.map((company) => (
              <Link key={company._id} href={`/companies/${company._id}`}>
                <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition cursor-pointer h-full">
                  {company.logo && (
                    <img
                      src={company.logo}
                      alt={company.name}
                      className="w-full h-32 object-cover rounded-lg mb-4"
                    />
                  )}
                  <h3 className="text-lg font-bold mb-2">{company.name}</h3>
                  <p className="text-sm text-gray-600 mb-2">{company.industry}</p>
                  <p className="text-sm text-gray-600 mb-4">📍 {company.location}</p>

                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm text-gray-600">Rating</p>
                      <p className="font-bold text-yellow-500">{(company.averageRating ?? 0).toFixed(1)} ⭐</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Followers</p>
                      <p className="font-bold">{company.followersCount}</p>
                    </div>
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
              className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50"
            >
              Previous
            </button>
            <span className="px-4 py-2">Page {page}</span>
            <button
              onClick={() => setPage(page + 1)}
              className="px-4 py-2 border border-gray-300 rounded-lg"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
