'use client';

import { useState, useEffect, useCallback } from 'react';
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
  recentReviews: Array<{
    _id: string;
    rating: number;
    review: string;
  }>;
}

export default function CompanyDetailPage() {
  const params = useParams();
  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [followed, setFollowed] = useState(false);
  const [followStatusLoaded, setFollowStatusLoaded] = useState(false);
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);
  const [reviewBusy, setReviewBusy] = useState(false);
  const [rating, setRating] = useState('5');
  const [review, setReview] = useState('');
  const [notice, setNotice] = useState('');

  const fetchCompany = useCallback(async () => {
    try {
      setLoading(true);
      setFollowStatusLoaded(false);
      const res = await fetch(`/api/companies/${params.id}`);
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Could not load company.');
      setCompany(data.data);
      const followResponse = await fetch(`/api/companies/${params.id}/follow`);
      const followData = await followResponse.json();
      if (!followResponse.ok) throw new Error(followData.error || 'Could not load follow status.');
      setFollowed(followData.following);
      setFollowStatusLoaded(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not load company.');
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void fetchCompany();
  }, [fetchCompany]);

  async function handleFollow() {
    setWorking(true); setError('');
    try {
      const method = followed ? 'DELETE' : 'POST';
      const res = await fetch(`/api/companies/${params.id}/follow`, { method });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update follow status.');
      setFollowed(!followed);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not update follow status.');
    } finally { setWorking(false); }
  }

  async function submitReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setReviewBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch(`/api/companies/${params.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: Number(rating), review }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not submit review.');
      setReview(''); setNotice('Your review has been published anonymously.');
      await fetchCompany();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not submit review.');
    } finally { setReviewBusy(false); }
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
          <p role="alert" className="text-gray-600">{error || 'Company not found'}</p>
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
        {error && <p role="alert" className="rounded bg-red-50 p-3 text-red-800">{error}</p>}
        {notice && <p role="status" className="rounded bg-green-50 p-3 text-green-800">{notice}</p>}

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
              disabled={working || !followStatusLoaded}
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
                  {(company.averageRating ?? 0).toFixed(1)} ⭐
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
            {company.recentReviews.length === 0 ? (
              <p className="text-gray-600">No reviews yet</p>
            ) : (
              <div className="space-y-4">
                {company.recentReviews.map((review) => (
                  <div key={review._id} className="p-4 border border-gray-200 rounded-lg">
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-semibold">Completion-confirmed student review</span>
                      <span className="text-yellow-500">★★★★★ {review.rating}/5</span>
                    </div>
                    <p className="text-gray-700">{review.review}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
          <form onSubmit={submitReview} className="mt-8 space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-5">
            <div>
              <h2 className="text-xl font-bold">Share your experience</h2>
              <p className="text-sm text-slate-600">Reviews are anonymous and require an administrator to confirm that you completed an internship with this company.</p>
            </div>
            <label className="block text-sm font-medium">Rating
              <select value={rating} onChange={event => setRating(event.target.value)} className="mt-1 block rounded border border-slate-300 bg-white p-2">
                {[5, 4, 3, 2, 1].map(value => <option key={value} value={value}>{value} / 5</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">Your review
              <textarea required maxLength={1000} value={review} onChange={event => setReview(event.target.value)} rows={4} className="mt-1 block w-full rounded border border-slate-300 bg-white p-2" />
            </label>
            <button disabled={reviewBusy} className="rounded-lg bg-blue-700 px-5 py-2 font-semibold text-white disabled:opacity-50">{reviewBusy ? 'Publishing…' : 'Publish review'}</button>
          </form>
        </div>
      </div>
    </div>
  );
}
