"use client";

import { useCallback, useEffect, useState } from "react";
import ReferralWorkspace from "@/components/alumni/ReferralWorkspace";
import { PageHeader } from "@/components/ui/PageHeader";

type Profile = { visible: boolean; acceptsReferrals: boolean; role: string; company: string; story: string };
type Alumni = Profile & { _id: string; user: { _id: string; name: string } };
type Data = { verified: boolean; profile: Profile | null; alumni: Alumni[] };
const empty = { visible: false, acceptsReferrals: false, role: "", company: "", story: "" };
const input = "w-full rounded border p-2";

export default function AlumniPage() {
  const [data, setData] = useState<Data | null>(null);
  const [profile, setProfile] = useState<Profile>(empty);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [working, setWorking] = useState(false);
  const load = useCallback(async () => {
    const response = await fetch("/api/alumni", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not load alumni.");
    setData(result);
    setProfile(result.profile ? { visible: result.profile.visible, acceptsReferrals: result.profile.acceptsReferrals === true, role: result.profile.role, company: result.profile.company, story: result.profile.story } : empty);
  }, []);
  useEffect(() => { void load().catch(error => setError(error instanceof Error ? error.message : "Could not load alumni.")); }, [load]);
  async function save(event: React.FormEvent) {
    event.preventDefault(); setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/alumni", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save your profile.");
      await load(); setNotice("Profile saved.");
    } catch (error) { setError(error instanceof Error ? error.message : "Could not save your profile."); }
    finally { setWorking(false); }
  }
  return <section className="student-feature space-y-6">
    <PageHeader eyebrow="Your community" title="Alumni network" subtitle="Discover the paths UNZA graduates have taken and build meaningful connections." />
    <p className="text-slate-600">Explore career stories from verified alumni. Contact an administrator to verify your alumni status.</p>
    {error && <p role="alert" className="rounded bg-red-50 p-3 text-red-800">{error}</p>}
    {notice && <p role="status" className="rounded bg-green-50 p-3 text-green-800">{notice}</p>}
    {data?.verified && <form className="space-y-3 rounded border p-4" onSubmit={save}>
      <h2 className="text-xl font-semibold">Your alumni story</h2>
      <label className="block">Current role<input className={input} required maxLength={160} value={profile.role} onChange={event => setProfile({ ...profile, role: event.target.value })} /></label>
      <label className="block">Current company<input className={input} required maxLength={160} value={profile.company} onChange={event => setProfile({ ...profile, company: event.target.value })} /></label>
      <label className="block">Career story<textarea className={input} required maxLength={3000} rows={5} value={profile.story} onChange={event => setProfile({ ...profile, story: event.target.value })} /></label>
      <label className="flex gap-2"><input type="checkbox" checked={profile.visible} onChange={event => setProfile({ ...profile, visible: event.target.checked })} /> Share my story with signed-in students</label>
      <label className="flex gap-2"><input type="checkbox" checked={profile.acceptsReferrals} onChange={event => setProfile({ ...profile, acceptsReferrals: event.target.checked })} /> Accept internship referral requests while my story is visible</label>
      <button disabled={working} className="rounded border px-3 py-2">Save profile</button>
    </form>}
    <section><h2 className="mb-3 text-xl font-semibold">Career stories</h2>
      {data && data.alumni.length === 0 && <p>No alumni stories have been shared yet.</p>}
      {data?.alumni.map(item => <article key={item._id} className="mb-3 rounded border p-4"><h3 className="font-semibold">{item.user.name}</h3><p>{item.role} · {item.company}</p><p className="mt-2 whitespace-pre-wrap">{item.story}</p></article>)}
    </section>
    {data && <ReferralWorkspace alumni={data.alumni.filter(item => item.acceptsReferrals)} />}
  </section>;
}
