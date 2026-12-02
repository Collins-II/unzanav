"use client";

import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";

type Person = { _id: string; name: string };
type Mentor = { user: Person; expertise: string; bio: string };
type RequestItem = { _id: string; mentor: Person | null; mentee: Person | null; message: string; status: string };
type Data = { profile: { available: boolean; expertise: string; bio: string } | null; mentors: Mentor[]; requests: RequestItem[] };
const input = "w-full rounded border p-2";

export default function MentorshipPage() {
  const { data: session } = useSession();
  const [data, setData] = useState<Data | null>(null);
  const [profile, setProfile] = useState({ available: false, expertise: "", bio: "" });
  const [message, setMessage] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [working, setWorking] = useState(false);
  const load = useCallback(async () => {
    const response = await fetch("/api/mentorship", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not load mentorship.");
    setData(result);
    setProfile(result.profile ? { available: result.profile.available, expertise: result.profile.expertise, bio: result.profile.bio } : { available: false, expertise: "", bio: "" });
  }, []);
  useEffect(() => { void load().catch(error => setError(error instanceof Error ? error.message : "Could not load mentorship.")); }, [load]);
  async function submit(body: object) {
    setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/mentorship", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update mentorship.");
      await load(); setNotice("Changes saved.");
    } catch (error) { setError(error instanceof Error ? error.message : "Could not update mentorship."); }
    finally { setWorking(false); }
  }
  return <section className="student-feature space-y-6">
    <PageHeader eyebrow="Your community" title="Peer mentorship" subtitle="Learn together, share your experience and grow your network." />
    <p className="text-slate-600">Opt in to be listed as a mentor, or request guidance from another student. Share only information you are comfortable disclosing.</p>
    {error && <p role="alert" className="rounded bg-red-50 p-3 text-red-800">{error}</p>}
    {notice && <p role="status" className="rounded bg-green-50 p-3 text-green-800">{notice}</p>}
    {data && <>
      <form className="space-y-3 rounded border p-4" onSubmit={event => { event.preventDefault(); void submit({ action: "profile", ...profile }); }}>
        <h2 className="text-xl font-semibold">Your mentor listing</h2>
        <label className="block">Areas of expertise<input className={input} required maxLength={200} value={profile.expertise} onChange={event => setProfile({ ...profile, expertise: event.target.value })} /></label>
        <label className="block">About your mentoring<textarea className={input} required maxLength={1000} value={profile.bio} onChange={event => setProfile({ ...profile, bio: event.target.value })} /></label>
        <label className="flex gap-2"><input type="checkbox" checked={profile.available} onChange={event => setProfile({ ...profile, available: event.target.checked })} /> List me as an available mentor</label>
        <button disabled={working} className="rounded border px-3 py-2">Save listing</button>
      </form>
      <section><h2 className="mb-3 text-xl font-semibold">Available mentors</h2>
        {data.mentors.length === 0 && <p>No mentors are listed yet.</p>}
        {data.mentors.filter(mentor => mentor.user._id !== session?.user?.id).map(mentor => <form key={mentor.user._id} className="mb-3 space-y-2 rounded border p-4" onSubmit={event => {
          event.preventDefault(); void submit({ action: "request", mentor: mentor.user._id, message: message[mentor.user._id] || "" });
        }}>
          <h3 className="font-semibold">{mentor.user.name}</h3><p>{mentor.expertise}</p><p className="whitespace-pre-wrap">{mentor.bio}</p>
          <label className="block">Request message<textarea className={input} required maxLength={1000} value={message[mentor.user._id] || ""} onChange={event => setMessage({ ...message, [mentor.user._id]: event.target.value })} /></label>
          <button disabled={working} className="rounded border px-3 py-2">Request mentorship</button>
        </form>)}
      </section>
      <section><h2 className="mb-3 text-xl font-semibold">Your mentorship requests</h2>
        {data.requests.length === 0 && <p>No requests yet.</p>}
        {data.requests.map(item => <div key={item._id} className="mb-3 rounded border p-4">
          <p>Mentor: {item.mentor?.name ?? "Unavailable"} · Mentee: {item.mentee?.name ?? "Unavailable"}</p>
          <p className="whitespace-pre-wrap">{item.message}</p><p>Status: {item.status}</p>
          {item.status === "pending" && item.mentor?._id === session?.user?.id && <div className="mt-2 flex gap-2">
            <button disabled={working} className="rounded border px-3 py-2" onClick={() => void submit({ action: "accept", id: item._id })}>Accept</button>
            <button disabled={working} className="rounded border px-3 py-2" onClick={() => void submit({ action: "decline", id: item._id })}>Decline</button>
          </div>}
          {item.status === "accepted" && <button disabled={working} className="mt-2 rounded border px-3 py-2" onClick={() => void submit({ action: "end", id: item._id })}>End mentorship</button>}
        </div>)}
      </section>
    </>}
  </section>;
}
