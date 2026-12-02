"use client";

import { useCallback, useEffect, useState } from "react";

type Referral = {
  _id: string; status: string; recommendation?: string;
  student: { _id: string; name: string } | null;
  alumni: { _id: string; name: string } | null;
  application: { internship: { title: string } | null } | null;
};
type Application = { _id: string; status: string; internship: { title: string } | null };

export default function ReferralWorkspace({ alumni }: { alumni: { user: { _id: string; name: string } }[] }) {
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [userId, setUserId] = useState("");
  const [verified, setVerified] = useState(false);
  const [applicationId, setApplicationId] = useState("");
  const [alumniId, setAlumniId] = useState("");
  const [recommendations, setRecommendations] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const load = useCallback(async () => {
    const [referralResponse, applicationResponse] = await Promise.all([
      fetch("/api/alumni/referrals", { cache: "no-store" }),
      fetch("/api/applications?limit=50", { cache: "no-store" }),
    ]);
    const [referralData, applicationData] = await Promise.all([referralResponse.json(), applicationResponse.json()]);
    if (!referralResponse.ok || !applicationResponse.ok) throw new Error(referralData.error || applicationData.error || "Could not load referrals.");
    setReferrals(referralData.referrals);
    setUserId(referralData.userId);
    setVerified(referralData.verified);
    setApplications(applicationData.data.filter((application: Application) => ["applied", "reviewing", "shortlisted", "interviewing"].includes(application.status)));
  }, []);
  useEffect(() => { void load().catch(error => setError(error instanceof Error ? error.message : "Could not load referrals.")); }, [load]);
  async function submit(body: object) {
    setWorking(true); setError("");
    try {
      const response = await fetch("/api/alumni/referrals", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update referral.");
      await load();
    } catch (error) { setError(error instanceof Error ? error.message : "Could not update referral."); }
    finally { setWorking(false); }
  }
  return <section className="space-y-3">
    <h2 className="text-xl font-semibold">Internship referrals</h2>
    <p>Requesting a referral shares your name and selected internship with the alumnus. A recommendation is shared with the hiring company; either party may revoke it. Anonymous initial review remains protected.</p>
    {error && <p role="alert" className="rounded bg-red-50 p-3 text-red-800">{error}</p>}
    <form className="space-y-2 rounded border p-4" onSubmit={event => {
      event.preventDefault();
      void submit({ action: "request", applicationId, alumniId });
    }}>
      <label className="block">Your application (up to 50 most recent)
        <select required className="w-full rounded border p-2" value={applicationId} onChange={event => setApplicationId(event.target.value)}>
          <option value="">Select an application</option>
          {applications.map(application => <option key={application._id} value={application._id}>{application.internship?.title ?? "Internship unavailable"} · {application.status}</option>)}
        </select>
      </label>
      <label className="block">Alumnus accepting requests
        <select required className="w-full rounded border p-2" value={alumniId} onChange={event => setAlumniId(event.target.value)}>
          <option value="">Select an alumnus</option>
          {alumni.filter(item => item.user._id !== userId).map(item => <option key={item.user._id} value={item.user._id}>{item.user.name}</option>)}
        </select>
      </label>
      <button disabled={working} className="rounded border px-3 py-2">Request referral</button>
    </form>
    {referrals.map(referral => <article key={referral._id} className="space-y-2 rounded border p-4">
      <p>{referral.student?.name ?? "Student unavailable"} → {referral.alumni?.name ?? "Alumnus unavailable"} · {referral.application?.internship?.title ?? "Internship unavailable"} · {referral.status}</p>
      {referral.recommendation && <p className="whitespace-pre-wrap">{referral.recommendation}</p>}
      {referral.status === "pending" && referral.alumni?._id === userId && verified && <form className="space-y-2" onSubmit={event => {
        event.preventDefault(); void submit({ action: "share", id: referral._id, recommendation: recommendations[referral._id] });
      }}>
        <label className="block">Recommendation to the employer<textarea required maxLength={3000} className="w-full rounded border p-2" value={recommendations[referral._id] ?? ""} onChange={event => setRecommendations({ ...recommendations, [referral._id]: event.target.value })} /></label>
        <button disabled={working} className="rounded border px-3 py-2">Share recommendation</button>{" "}
        <button type="button" disabled={working} className="rounded border px-3 py-2" onClick={() => void submit({ action: "decline", id: referral._id })}>Decline</button>
      </form>}
      {["pending", "shared"].includes(referral.status) && <button disabled={working} className="rounded border px-3 py-2" onClick={() => {
        if (window.confirm("Revoke this referral? The employer will no longer see it.")) void submit({ action: "revoke", id: referral._id });
      }}>Revoke</button>}
    </article>)}
  </section>;
}
