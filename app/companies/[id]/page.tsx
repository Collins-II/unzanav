'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

interface CompanyProfile {
  _id: string;
  name: string;
  logo: string;
  description: string;
  website: string;
  location: string;
  industry: string;
  size: string;
  averageRating: number;
  reviewsCount: number;
  internshipsPosted: number;
  reviews: Array<{
    _id: string;
    rating: number;
    review: string;
    student: { firstName: string; lastName: string };
  }>;
}

export default function CompanyDetailPage() {
  const params = useParams();
  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [internships, setInternships] = useState([]);
  const [followed, setFollowed] = useState(false);

  useEffect(() => {
    fetchCompany();
  }, [params.id]);

  async function fetchCompany() {
    try {
      setLoading(true);
      const res = await fetch(`/api/companies/${params.id}`);
      const data = await res.json();
      if (data.success) {
        setCompany(data.data);
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleFollow() {
    const studentId = localStorage.getItem('studentId');
    if (!studentId) {
      alert('Please log in to follow');
      return;
    }

    try {
      const method = followed ? 'DELETE' : 'POST';
      const params = followed ? `?studentId=${studentId}` : '';
      const res = await fetch(`/api/companies/${params.id}/follow${params}`, { method });
      if (res.ok) {
        setFollowed(!followed);
      }
    } catch (error) {
      console.error('Error:', error);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        </div>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-4xl mx-auto">
          <p className="text-gray-600">Company not found</p>
          <Link href="/internships" className="text-blue-600">
            Back to internships
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <Link href="/internships" className="text-blue-600 mb-6">
          ← Back
        </Link>

        <div className="bg-white rounded-lg shadow-lg p-8">
          <div className="flex justify-between items-start mb-8">
            <div className="flex gap-6">
              {company.logo && <img src={company.logo} alt={company.name} className="w-32 h-32 rounded-lg object-cover" />}
              <div>
                <h1 className="text-4xl font-bold mb-2">{company.name}</h1>
                <p className="text-gray-600 mb-2">{company.industry}</p>
                <div className="flex gap-4 text-sm text-gray-600">
                  <span>📍 {company.location}</span>
                  <span>👥 {company.size}</span>
                </div>
              </div>
            </div>

            <button
              onClick={handleFollow}
              className={`px-6 py-2 rounded-lg font-bold ${
                followed
                  ? 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {followed ? 'Following' : 'Follow'}
            </button>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold mb-4">About</h2>
            <p className="text-gray-700 mb-4">{company.description}</p>
            {company.website && (
              <a href={company.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                Visit Website →
              </a>
            )}
          </div>

          <div className="mb-8 p-4 bg-blue-50 rounded-lg">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-gray-600">Rating</p>
                <p className="text-2xl font-bold text-blue-600">
                  {company.averageRating.toFixed(1)} ⭐
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Reviews</p>
                <p className="text-2xl font-bold">{company.reviewsCount}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Internships</p>
                <p className="text-2xl font-bold">{company.internshipsPosted}</p>
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-bold mb-4">Recent Reviews</h2>
            {company.reviews.length === 0 ? (
              <p className="text-gray-600">No reviews yet</p>
            ) : (
              <div className="space-y-4">
                {company.reviews.map((review) => (
                  <div key={review._id} className="p-4 border border-gray-200 rounded-lg">
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-semibold">
                        {review.student.firstName} {review.student.lastName}
                      </span>
                      <span className="text-yellow-500">★★★★★ {review.rating}/5</span>
                    </div>
                    <p className="text-gray-700">{review.review}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
