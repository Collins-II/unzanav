'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Application {
  _id: string;
  internship: { title: string; company: { name: string } };
  status: string;
  appliedDate: string;
  score?: number;
}

export default function MyApplicationsPage() {
  const router = useRouter();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [studentId, setStudentId] = useState('');

  useEffect(() => {
    const id = localStorage.getItem('studentId');
    if (id) setStudentId(id);
  }, []);

  useEffect(() => {
    if (studentId) fetchApplications();
  }, [statusFilter, studentId]);

  async function fetchApplications() {
    try {
      setLoading(true);
      const params = new URLSearchParams({ studentId, ...(statusFilter && { status: statusFilter }) });
      const res = await fetch(`/api/applications?${params}`);
      const data = await res.json();
      if (data.success) setApplications(data.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  }

  const statusColors: Record<string, string> = {
    applied: 'bg-blue-100 text-blue-800',
    reviewing: 'bg-yellow-100 text-yellow-800',
    shortlisted: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
    accepted: 'bg-green-100 text-green-800',
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold">My Applications</h1>
          <Link href="/internships" className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700">
            Browse Internships
          </Link>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          </div>
        ) : applications.length === 0 ? (
          <div className="bg-white p-8 rounded-lg shadow text-center">
            <p className="text-gray-600 mb-4">No applications yet</p>
            <Link href="/internships" className="text-blue-600 hover:underline">
              Start applying →
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => (
              <div key={app._id} className="bg-white p-6 rounded-lg shadow">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-xl font-bold">{app.internship.title}</h3>
                    <p className="text-gray-600">{app.internship.company.name}</p>
                    <p className="text-sm text-gray-500">
                      Applied: {new Date(app.appliedDate).toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-medium ${
                      statusColors[app.status] || 'bg-gray-100'
                    }`}
                  >
                    {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                  </span>
                </div>
                {app.score && <p className="mt-2 text-sm text-gray-600">Match Score: {app.score}%</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
