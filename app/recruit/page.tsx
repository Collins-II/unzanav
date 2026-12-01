'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Application {
  _id: string;
  internship: { title: string };
  student: { firstName: string; lastName: string; profileImage: string };
  status: string;
  score: number;
  appliedDate: string;
}

export default function RecruiterDashboard() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [companyId, setCompanyId] = useState('');

  useEffect(() => {
    const id = localStorage.getItem('companyId');
    if (id) setCompanyId(id);
  }, []);

  useEffect(() => {
    if (companyId) fetchApplications();
  }, [statusFilter, companyId]);

  async function fetchApplications() {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        companyId,
        ...(statusFilter && { status: statusFilter }),
      });

      const res = await fetch(`/api/recruit/applications?${params}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      const data = await res.json();

      if (data.success) {
        setApplications(data.data);
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  }

  const statuses = ['applied', 'reviewing', 'shortlisted', 'rejected', 'accepted'];
  const statusColors: Record<string, string> = {
    applied: 'bg-blue-100 text-blue-800',
    reviewing: 'bg-yellow-100 text-yellow-800',
    shortlisted: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
    accepted: 'bg-green-100 text-green-800',
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold">Recruiter Dashboard</h1>
          <Link href="/recruit/internships" className="bg-blue-600 text-white px-6 py-2 rounded-lg">
            Post Internship
          </Link>
        </div>

        <div className="mb-6">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg"
          >
            <option value="">All Applications</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-100 border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Student</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Position</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Applied</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Score</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Action</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app._id} className="border-b hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <span className="font-medium">{app.student.firstName} {app.student.lastName}</span>
                    </td>
                    <td className="px-6 py-4">{app.internship.title}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(app.appliedDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 font-semibold">{app.score}%</td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-medium ${
                          statusColors[app.status] || 'bg-gray-100'
                        }`}
                      >
                        {app.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <Link
                        href={`/recruit/applications/${app._id}`}
                        className="text-blue-600 hover:underline font-medium"
                      >
                        Review
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
