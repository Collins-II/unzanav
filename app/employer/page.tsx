"use client";

import { signOut } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import TrainingWorkspace from "@/components/training/TrainingWorkspace";
import EmployerReferrals from "@/components/alumni/EmployerReferrals";
import EmployerSkillRequest from "@/components/network/EmployerSkillRequest";

type Listing = { _id: string; title: string; description: string; location: string; industry: string; duration: string; remote: boolean; requiredSkills?: string[]; minimumCumulativeAverage?: number | null; status: string; reviewReason?: string; applicationDeadline: string; startDate: string; applicationsCount: number };
type Result = { company: { name: string } | null; listings: Listing[]; hasMore: boolean };
type Interview = { scheduledAt?: string; location?: string; outcome?: string; feedback?: string };
type Application = { _id: string; student?: { name: string; studentId: string } | null; internship: { title: string } | null; status: string; coverLetter?: string | null; anonymous?: boolean; interview?: Interview; interviewHistory?: Interview[]; offer?: { response?: string } };
type ApplicationPage = { data: Application[]; pagination: { pages: number } };
const initial = { title: "", description: "", location: "", industry: "", duration: "3 months", remote: false, blindReview: false, requiredSkills: "", minimumCumulativeAverage: "", applicationDeadline: "", startDate: "" };
const input = "w-full rounded border border-slate-300 px-3 py-2";
const parseSkills = (value: string) => value.split(",").map(skill => skill.trim()).filter(Boolean);

function localDate(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function ListingEditor({ listing, onUpdated }: { listing: Listing; onUpdated: () => Promise<void> }) {
  const [draft, setDraft] = useState({
    title: listing.title, description: listing.description, location: listing.location, industry: listing.industry,
    duration: listing.duration, remote: listing.remote, requiredSkills: (listing.requiredSkills ?? []).join(", "), minimumCumulativeAverage: listing.minimumCumulativeAverage?.toString() ?? "", applicationDeadline: localDate(listing.applicationDeadline), startDate: localDate(listing.startDate),
  });
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  async function submit(body: object) {
    setWorking(true); setError("");
    try {
      const response = await fetch(`/api/employer/internships/${listing._id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update internship.");
      await onUpdated();
    } catch (error) { setError(error instanceof Error ? error.message : "Could not update internship."); }
    finally { setWorking(false); }
  }
  return <div className="mb-2 rounded border p-3">
    <strong>{listing.title}</strong><p>{listing.status} · {listing.applicationsCount} applications · Deadline {new Date(listing.applicationDeadline).toLocaleString()}</p>
    {listing.reviewReason && <p>Administrator feedback: {listing.reviewReason}</p>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {["active", "pending_review", "rejected"].includes(listing.status) && <>
      <details><summary className="cursor-pointer">Edit internship</summary>
        <p>Changes require administrator review before the listing is visible again. Existing applications remain available.</p>
        <form className="space-y-2" onSubmit={event => {
          event.preventDefault();
          void submit({ action: "edit", ...draft, requiredSkills: parseSkills(draft.requiredSkills), minimumCumulativeAverage: draft.minimumCumulativeAverage === "" ? null : Number(draft.minimumCumulativeAverage), applicationDeadline: new Date(draft.applicationDeadline).toISOString(), startDate: new Date(draft.startDate).toISOString() });
        }}>
          {(["title", "location", "industry"] as const).map(key => <label key={key} className="block capitalize">{key}<input className={input} required value={draft[key]} onChange={event => setDraft({ ...draft, [key]: event.target.value })} /></label>)}
          <label className="block">Description<textarea className={input} required value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })} /></label>
          <label className="block">Required skills (comma separated)<input className={input} value={draft.requiredSkills} onChange={event => setDraft({ ...draft, requiredSkills: event.target.value })} /></label>
          <label className="block">Minimum C.A (optional, 0–5)<input className={input} type="number" min="0" max="5" step="0.01" value={draft.minimumCumulativeAverage} onChange={event => setDraft({ ...draft, minimumCumulativeAverage: event.target.value })} /></label>
          <label className="block">Duration<select className={input} value={draft.duration} onChange={event => setDraft({ ...draft, duration: event.target.value })}>{["3 months", "6 months", "9 months", "12 months"].map(value => <option key={value}>{value}</option>)}</select></label>
          <label className="flex gap-2"><input type="checkbox" checked={draft.remote} onChange={event => setDraft({ ...draft, remote: event.target.checked })} /> Remote</label>
          <label className="block">Application deadline (local time)<input className={input} type="datetime-local" required value={draft.applicationDeadline} onChange={event => setDraft({ ...draft, applicationDeadline: event.target.value })} /></label>
          <label className="block">Start date (local time)<input className={input} type="datetime-local" required value={draft.startDate} onChange={event => setDraft({ ...draft, startDate: event.target.value })} /></label>
          <button disabled={working} className="rounded border px-3 py-2">Save changes</button>
        </form>
      </details>
      <button disabled={working} className="mt-2 rounded border px-3 py-2" onClick={() => {
        if (window.confirm("Close this listing? Existing applications can still be reviewed.")) void submit({ action: "close" });
      }}>Close listing</button>
    </>}
  </div>;
}

function PipelineActions({ application, onUpdated }: { application: Application; onUpdated: () => Promise<void> }) {
  const [scheduledAt, setScheduledAt] = useState("");
  const [location, setLocation] = useState("");
  const [instructions, setInstructions] = useState("");
  const [letter, setLetter] = useState("");
  const [outcome, setOutcome] = useState("passed");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const actionable = ["applied", "reviewing", "shortlisted", "interviewing"].includes(application.status);
  async function submit(body: object) {
    setWorking(true); setError("");
    try {
      const response = await fetch(`/api/applications/${application._id}/pipeline`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update the pipeline.");
      setLetter(""); await onUpdated();
    } catch (error) { setError(error instanceof Error ? error.message : "Could not update the pipeline."); }
    finally { setWorking(false); }
  }
  return <div className="mt-3 space-y-3">
    {application.interviewHistory && application.interviewHistory.length > 0 && <details><summary>Previous interviews</summary>
      {application.interviewHistory.map((interview, index) => <p key={index}>Round {index + 1}: {interview.scheduledAt && new Date(interview.scheduledAt).toLocaleString()} · {interview.location} · {interview.outcome} {interview.feedback && `· ${interview.feedback}`}</p>)}
    </details>}
    {application.interview?.scheduledAt && <p>Interview: {new Date(application.interview.scheduledAt).toLocaleString()} · {application.interview.location}</p>}
    {application.interview?.outcome && <p>Interview outcome: {application.interview.outcome}</p>}
    {application.offer?.response && <p>Offer response: {application.offer.response}</p>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {actionable && <>
      <details><summary className="cursor-pointer">{application.interview?.outcome ? "Schedule next interview round" : "Schedule or reschedule interview"}</summary>
        <form className="space-y-2" onSubmit={event => {
          event.preventDefault();
          void submit({ action: application.interview?.outcome ? "nextInterview" : "schedule", scheduledAt: new Date(scheduledAt).toISOString(), location, instructions });
        }}>
          <label className="block">Date and time (local)<input className={input} type="datetime-local" required value={scheduledAt} onChange={event => setScheduledAt(event.target.value)} /></label>
          <label className="block">Location or meeting details<input className={input} required maxLength={500} value={location} onChange={event => setLocation(event.target.value)} /></label>
          <label className="block">Instructions<textarea className={input} maxLength={2000} value={instructions} onChange={event => setInstructions(event.target.value)} /></label>
          <button disabled={working} className="rounded border px-3 py-2">Save interview</button>
        </form>
      </details>
      <details><summary className="cursor-pointer">Send offer</summary>
        <form className="space-y-2" onSubmit={event => { event.preventDefault(); void submit({ action: "offer", letter }); }}>
          <label className="block">Offer letter<textarea className={input} required maxLength={10000} rows={5} value={letter} onChange={event => setLetter(event.target.value)} /></label>
          <button disabled={working} className="rounded border px-3 py-2">Send offer to student</button>
        </form>
      </details>
      {application.status === "interviewing" && application.interview?.scheduledAt && <details><summary className="cursor-pointer">Record interview outcome</summary>
        <form className="space-y-2" onSubmit={event => { event.preventDefault(); void submit({ action: "outcome", outcome, feedback }); }}>
          <label className="block">Outcome<select className={input} value={outcome} onChange={event => setOutcome(event.target.value)}><option value="passed">Passed</option><option value="failed">Failed</option></select></label>
          <label className="block">Feedback shared with the student<textarea className={input} maxLength={2000} value={feedback} onChange={event => setFeedback(event.target.value)} /></label>
          <button disabled={working} className="rounded border px-3 py-2">Save outcome</button>
        </form>
      </details>}
    </>}
  </div>;
}

export default function EmployerWorkspace() {
  const [data, setData] = useState<Result | null>(null);
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [working, setWorking] = useState(false);
  const [applications, setApplications] = useState<ApplicationPage | null>(null);
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/employer/internships", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load employer workspace.");
      setData(result); setError("");
    } catch (error) { setError(error instanceof Error ? error.message : "Could not load employer workspace."); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const loadApplications = useCallback(async () => {
    try {
      const response = await fetch(`/api/recruit/applications?page=${page}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load applications.");
      setApplications(result);
    } catch (error) { setError(error instanceof Error ? error.message : "Could not load applications."); }
  }, [page]);
  useEffect(() => { void loadApplications(); }, [loadApplications]);

  async function updateStatus(id: string, status: string) {
    setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/applications/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update application.");
      setNotice("Application updated.");
      await loadApplications();
    } catch (error) { setError(error instanceof Error ? error.message : "Could not update application."); }
    finally { setWorking(false); }
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/employer/internships", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...draft, requiredSkills: parseSkills(draft.requiredSkills), minimumCumulativeAverage: draft.minimumCumulativeAverage === "" ? null : Number(draft.minimumCumulativeAverage), applicationDeadline: new Date(draft.applicationDeadline).toISOString(),
          startDate: new Date(draft.startDate).toISOString(),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not create internship.");
      setDraft(initial); setNotice("Internship submitted for administrator review."); await load();
    } catch (error) { setError(error instanceof Error ? error.message : "Could not create internship."); }
    finally { setWorking(false); }
  }

  return <main className="mx-auto max-w-4xl space-y-6 p-6">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-3xl font-bold">Employer workspace</h1><p>{data?.company?.name}</p></div>
      <button className="rounded border px-4 py-2" onClick={() => void signOut({ callbackUrl: "/employer/login" })}>Sign out</button>
    </header>
    {error && <p role="alert" className="rounded bg-red-50 p-3 text-red-800">{error}</p>}
    {notice && <p role="status" className="rounded bg-green-50 p-3 text-green-800">{notice}</p>}
    {data && <>
      <form className="space-y-3 rounded border p-4" onSubmit={create}>
        <h2 className="text-xl font-semibold">Submit internship for review</h2>
        {(["title", "location", "industry"] as const).map(key => <label key={key} className="block capitalize">{key}
          <input className={input} required value={draft[key]} onChange={event => setDraft({ ...draft, [key]: event.target.value })} />
        </label>)}
        <label className="block">Description<textarea className={input} required rows={4} value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })} /></label>
        <label className="block">Required skills (comma separated)<input className={input} value={draft.requiredSkills} onChange={event => setDraft({ ...draft, requiredSkills: event.target.value })} /></label>
        <label className="block">Minimum C.A (optional, 0–5)<input className={input} type="number" min="0" max="5" step="0.01" value={draft.minimumCumulativeAverage} onChange={event => setDraft({ ...draft, minimumCumulativeAverage: event.target.value })} /></label>
        <label className="block">Duration<select className={input} value={draft.duration} onChange={event => setDraft({ ...draft, duration: event.target.value })}>{["3 months", "6 months", "9 months", "12 months"].map(value => <option key={value}>{value}</option>)}</select></label>
        <label className="flex gap-2"><input type="checkbox" checked={draft.remote} onChange={event => setDraft({ ...draft, remote: event.target.checked })} /> Remote</label>
        <label className="flex gap-2"><input type="checkbox" checked={draft.blindReview} onChange={event => setDraft({ ...draft, blindReview: event.target.checked })} /> Hide applicant identity and application text during initial review</label>
        <label className="block">Application deadline (local time)<input className={input} type="datetime-local" required value={draft.applicationDeadline} onChange={event => setDraft({ ...draft, applicationDeadline: event.target.value })} /></label>
        <label className="block">Start date (local time)<input className={input} type="datetime-local" required value={draft.startDate} onChange={event => setDraft({ ...draft, startDate: event.target.value })} /></label>
        <button disabled={working} className="rounded bg-emerald-700 px-4 py-2 text-white disabled:opacity-50">Submit for review</button>
      </form>
      <section><h2 className="mb-3 text-xl font-semibold">Your internships</h2>
        {data.listings.length === 0 && <p>No internships posted yet.</p>}
        {data.listings.map(listing => <ListingEditor key={listing._id} listing={listing} onUpdated={load} />)}
        {data.hasMore && <p>Only the 100 most recent internships are shown.</p>}
      </section>
      <section><h2 className="mb-3 text-xl font-semibold">Applications</h2>
        {applications && applications.data.length === 0 && <p>No applications yet.</p>}
        {applications?.data.map(application => <div key={application._id} className="mb-2 rounded border p-3">
          <strong>{application.anonymous ? "Anonymous applicant" : application.student?.name ?? "Student unavailable"}</strong>
          <p>{application.student?.studentId} · {application.internship?.title ?? "Internship unavailable"}</p>
          {application.anonymous && <p>Identity and application text are hidden until the application leaves initial review.</p>}
          {application.coverLetter && <p className="my-2 whitespace-pre-wrap">{application.coverLetter}</p>}
          <label>Status <select className="ml-2 rounded border p-2" value={application.status} disabled={working || ["withdrawn", "offered", "offer_accepted", "offer_declined"].includes(application.status)} onChange={event => void updateStatus(application._id, event.target.value)}>
            {["applied", "reviewing", "shortlisted", "rejected", "accepted", ...(["applied", "reviewing", "shortlisted", "rejected", "accepted"].includes(application.status) ? [] : [application.status])].map(status => <option key={status} value={status}>{status}</option>)}
          </select></label>
          <PipelineActions application={application} onUpdated={loadApplications} />
          {application.status === "offer_accepted" && application.offer?.response === "accepted" && <EmployerSkillRequest applicationId={application._id} />}
          {!application.anonymous && <EmployerReferrals applicationId={application._id} />}
        </div>)}
        {applications && applications.pagination.pages > 1 && <div className="flex items-center gap-3">
          <button disabled={page === 1} onClick={() => setPage(current => current - 1)} className="rounded border px-3 py-2 disabled:opacity-50">Previous</button>
          <span>Page {page} of {applications.pagination.pages}</span>
          <button disabled={page >= applications.pagination.pages} onClick={() => setPage(current => current + 1)} className="rounded border px-3 py-2 disabled:opacity-50">Next</button>
        </div>}
      </section>
      <TrainingWorkspace employer />
    </>}
  </main>;
}
