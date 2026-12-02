'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Application {
  _id: string;
  internship: { title: string } | null;
  company: { name: string } | null;
  status: string;
  appliedDate: string;
  score?: number;
  interview?: { scheduledAt?: string; location?: string; instructions?: string; outcome?: string; feedback?: string };
  interviewHistory?: { scheduledAt?: string; location?: string; instructions?: string; outcome?: string; feedback?: string }[];
  offer?: { letter?: string; response?: string };
  timeline: { status?: string; date?: string }[];
}

export default function MyApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function fetchApplications() {
      try {
        setLoading(true);
        setError(null);
        const params = new URLSearchParams({ page: String(page), ...(statusFilter ? { status: statusFilter } : {}) });
        const res = await fetch(`/api/applications?${params}`, { signal: controller.signal });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(res.status === 401 ? 'Please sign in to view your applications.' : data.error || 'Could not load applications.');
        }
        setApplications(data.data);
        setTotalPages(data.pagination.pages);
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error instanceof Error ? error.message : 'Could not load applications.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void fetchApplications();
    return () => controller.abort();
  }, [statusFilter, page, revision]);

  async function pipelineAction(id: string, action: "accept" | "decline" | "withdraw") {
    if (!window.confirm(`Confirm you want to ${action} ${action === "withdraw" ? "this application" : "this offer"}?`)) return;
    setWorking(true); setActionError(null);
    try {
      const response = await fetch(`/api/applications/${id}/pipeline`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update application.");
      setRevision(value => value + 1);
    } catch (error) { setActionError(error instanceof Error ? error.message : "Could not update application."); }
    finally { setWorking(false); }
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

        <label className="mb-6 block text-sm font-medium text-gray-700">
          Filter by status
          <select
            value={statusFilter}
            onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}
            className="ml-3 rounded-lg border border-gray-300 px-3 py-2"
          >
            <option value="">All applications</option>
            {['applied', 'reviewing', 'shortlisted', 'interviewing', 'offered', 'offer_accepted', 'offer_declined', 'rejected', 'accepted', 'withdrawn'].map(status => (
              <option key={status} value={status}>{status.charAt(0).toUpperCase() + status.slice(1)}</option>
            ))}
          </select>
        </label>

        {actionError && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-4 text-red-700">{actionError}</p>}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          </div>
        ) : error ? (
          <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>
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
                    <h3 className="text-xl font-bold">{app.internship?.title ?? 'Internship unavailable'}</h3>
                    <p className="text-gray-600">{app.company?.name ?? 'Company unavailable'}</p>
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
                {app.timeline?.length > 0 && <details className="mt-3"><summary>Application timeline</summary>
                  <ol className="mt-2 space-y-1">{app.timeline.map((entry, index) => <li key={`${entry.date}-${index}`}>{entry.status?.replaceAll("_", " ")}{entry.date && ` · ${new Date(entry.date).toLocaleString()}`}</li>)}</ol>
                </details>}
                {app.interviewHistory && app.interviewHistory.length > 0 && <details className="mt-3"><summary>Previous interviews</summary>
                  {app.interviewHistory.map((interview, index) => <div key={index} className="mt-2">
                    <p>Round {index + 1}: {interview.scheduledAt && new Date(interview.scheduledAt).toLocaleString()} · {interview.location}</p>
                    {interview.outcome && <p>Outcome: {interview.outcome}</p>}
                    {interview.feedback && <p className="whitespace-pre-wrap">{interview.feedback}</p>}
                  </div>)}
                </details>}
                {app.interview?.scheduledAt && <div className="mt-4"><h4 className="font-semibold">Interview</h4>
                  <p>{new Date(app.interview.scheduledAt).toLocaleString()} · {app.interview.location}</p>
                  {app.interview.instructions && <p className="whitespace-pre-wrap">{app.interview.instructions}</p>}
                  {app.interview.outcome && <p>Outcome: {app.interview.outcome}</p>}
                  {app.interview.feedback && <p className="whitespace-pre-wrap">{app.interview.feedback}</p>}
                </div>}
                {app.offer?.letter && <div className="mt-4"><h4 className="font-semibold">Offer letter</h4>
                  <p className="whitespace-pre-wrap">{app.offer.letter}</p>
                  {app.status === "offered" && <div className="mt-2 flex gap-2">
                    <button disabled={working} className="rounded border px-3 py-2" onClick={() => void pipelineAction(app._id, "accept")}>Accept offer</button>
                    <button disabled={working} className="rounded border px-3 py-2" onClick={() => void pipelineAction(app._id, "decline")}>Decline offer</button>
                  </div>}
                </div>}
                {["applied", "reviewing", "shortlisted", "interviewing", "offered"].includes(app.status) && <button disabled={working} className="mt-3 rounded border px-3 py-2" onClick={() => void pipelineAction(app._id, "withdraw")}>Withdraw application</button>}
              </div>
            ))}
          </div>
        )}
        {!loading && !error && totalPages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-4">
            <button type="button" disabled={page <= 1} onClick={() => setPage(current => current - 1)} className="rounded border px-3 py-2 disabled:opacity-50">Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage(current => current + 1)} className="rounded border px-3 py-2 disabled:opacity-50">Next</button>
          </div>
        )}
      </div>
    </div>
  );
}
