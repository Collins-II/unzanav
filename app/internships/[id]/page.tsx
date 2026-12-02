'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

interface Internship {
  _id: string;
  title: string;
  description: string;
  company: { _id: string; name: string; logo: string };
  location: string;
  remote: boolean;
  blindReview?: boolean;
  duration: string;
  salary?: number;
  requiredSkills: string[];
  preferredSkills: string[];
  minimumCumulativeAverage?: number | null;
  industry: string;
  experienceLevel: string;
  applicationDeadline: string;
  startDate: string;
  status: string;
}

export default function InternshipDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [internship, setInternship] = useState<Internship | null>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [applyError, setApplyError] = useState<string | null>(null);

  useEffect(() => {
    fetchInternship();
  }, [params.id]);

  async function fetchInternship() {
    try {
      setLoading(true);
      const res = await fetch(`/api/internships/${params.id}`);
      const data = await res.json();
      if (data.success) {
        setInternship(data.data);
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    try {
      setApplying(true);
      setApplyError(null);
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          internshipId: params.id,
          coverLetter,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        router.push('/my-applications');
      } else {
        setApplyError(res.status === 401 ? 'Please sign in to apply.' : data.error || 'Failed to apply');
      }
    } catch (error) {
      console.error('Error:', error);
      setApplyError('Could not submit your application. Please try again.');
    } finally {
      setApplying(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!internship) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-4xl mx-auto">
          <p>Internship not found</p>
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

        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-blue-800 p-8 text-white">
            <h1 className="text-4xl font-bold mb-2">{internship.title}</h1>
            <p className="text-blue-100 text-lg">{internship.company.name}</p>
          </div>

          <div className="p-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <div>
                <p className="text-sm text-gray-600">Location</p>
                <p className="font-semibold">{internship.location}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Duration</p>
                <p className="font-semibold">{internship.duration}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Level</p>
                <p className="font-semibold capitalize">{internship.experienceLevel}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Remote</p>
                <p className="font-semibold">{internship.remote ? 'Yes' : 'No'}</p>
              </div>
            </div>

            {internship.salary && (
              <div className="mb-8 p-4 bg-green-50 rounded-lg">
                <p className="text-green-800 font-semibold">💰 {internship.salary} per month</p>
              </div>
            )}

            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4">Description</h2>
              <p className="text-gray-700 whitespace-pre-wrap">{internship.description}</p>
              {internship.blindReview && <p className="mt-3">Initial review hides your identity and application text until your application leaves that stage.</p>}
            </div>

            <div className="mb-8">
              <h3 className="text-lg font-bold mb-3">Required Skills</h3>
              {typeof internship.minimumCumulativeAverage === 'number' && <p className="mb-3 text-sm text-gray-700">Employer&apos;s minimum C.A: {internship.minimumCumulativeAverage.toFixed(2)} / 5</p>}
              <div className="flex flex-wrap gap-2">
                {internship.requiredSkills.map((skill) => (
                  <span key={skill} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {internship.preferredSkills.length > 0 && (
              <div className="mb-8">
                <h3 className="text-lg font-bold mb-3">Preferred Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {internship.preferredSkills.map((skill) => (
                    <span key={skill} className="px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-sm">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <Link
              href={`/companies/${internship.company._id}`}
              className="mb-8 inline-block text-blue-600 hover:underline font-medium"
            >
              View Company Profile →
            </Link>

            {internship.status === 'active' && !showApplyForm && (
              <button
                onClick={() => setShowApplyForm(true)}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700"
              >
                Apply Now
              </button>
            )}

            {showApplyForm && (
              <form onSubmit={handleApply} className="p-6 bg-blue-50 rounded-lg">
                <h3 className="text-xl font-bold mb-4">Apply for this Internship</h3>
                {applyError && <p role="alert" className="mb-4 text-sm text-red-700">{applyError}</p>}

                <div className="mb-4">
                  <label className="block text-gray-700 font-semibold mb-2">Cover Letter</label>
                  <textarea
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    placeholder="Tell us why you're interested..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg h-32"
                  />
                </div>

                <div className="flex gap-4">
                  <button
                    type="submit"
                    disabled={applying}
                    className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-bold hover:bg-blue-700 disabled:opacity-50"
                  >
                    {applying ? 'Submitting...' : 'Submit Application'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowApplyForm(false)}
                    className="flex-1 bg-gray-300 text-gray-800 py-2 rounded-lg font-bold"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
