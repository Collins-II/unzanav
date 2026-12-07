"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { Check, RefreshCw } from "lucide-react";
import type { IbApplication } from "@/lib/internbridge";
import { PageHeader } from "@/components/ui/PageHeader";
import { CompanyMark, STATUS_STEPS, statusBadge } from "@/components/internships/shared";

const LABEL: Record<string, string> = { applied: "Applied", reviewing: "In review", shortlisted: "Shortlisted", interview: "Interview", offered: "Offer", rejected: "Not selected" };

function Progress({ status }: { status: string }) {
  if (status === "rejected") return <p className="text-xs text-slate-500">The employer has closed this application.</p>;
  const current = STATUS_STEPS.indexOf(status as (typeof STATUS_STEPS)[number]);
  return <ol className="flex items-center gap-1.5" aria-label="Application progress">
    {STATUS_STEPS.map((step, i) => <li key={step} className="flex flex-1 flex-col gap-1">
      <span className={`h-1.5 rounded-full ${i <= current ? "bg-[var(--brand)]" : "bg-slate-200"}`} />
      <span className={`text-[10px] ${i === current ? "font-bold text-[var(--brand-ink)]" : "text-slate-400"}`}>{LABEL[step]}</span>
    </li>)}
  </ol>;
}

function SyncCard() {
  const [state, setState] = useState<"idle" | "working" | "done" | "error">("idle");
  const [message, setMessage] = useState("");
  async function sync() {
    setState("working");
    try {
      const res = await fetch("/api/internbridge/sync", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sync failed.");
      setMessage(data.shared
        ? `Profile and ${data.records} course result${data.records === 1 ? "" : "s"} shared. Your recruiter rating is ${Number(data.rating).toFixed(1)} / 5.`
        : "Profile shared. Academic results stay private until you enable sharing in Academic results.");
      setState("done");
    } catch (err) { setMessage(err instanceof Error ? err.message : "Sync failed."); setState("error"); }
  }
  return <div className="ui-card flex flex-wrap items-center justify-between gap-4">
    <div className="max-w-xl">
      <h2 className="font-semibold text-[var(--brand-ink)]">Your recruiter profile</h2>
      <p className="mt-1 text-sm text-slate-600">Subscribed employers on InternBridge can see your profile and, if you allow it, your academic standing to shortlist you. Keep it current.</p>
      {message && <p role="status" className={`mt-2 text-sm ${state === "error" ? "text-red-700" : "text-[var(--brand)]"}`}>{message}</p>}
    </div>
    <button className="ui-btn ui-btn-secondary" onClick={sync} disabled={state === "working"}>
      <RefreshCw size={15} aria-hidden="true" className={state === "working" ? "spin" : ""} />{state === "working" ? "Syncing…" : "Sync my profile"}
    </button>
  </div>;
}

function Applications() {
  const searchParams = useSearchParams();
  const applied = searchParams.get("applied") === "1";
  const syncFailed = applied && searchParams.get("sync") === "failed";
  const achievementFailed = applied && searchParams.get("achievement") === "failed";
  const [items, setItems] = useState<IbApplication[] | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    setError("");
    fetch("/api/applications", { cache: "no-store" })
      .then(async res => {
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(res.status === 401 ? "Please sign in to view your applications." : data.error || "Could not load applications.");
        setItems(data.data);
      })
      .catch(err => setError(err instanceof Error ? err.message : "Could not load applications."));
  }, []);
  useEffect(() => { load(); }, [load]);

  return <section className="student-feature mx-auto max-w-4xl space-y-6 px-4 py-8">
    <PageHeader eyebrow="Careers · via InternBridge" title="My applications"
      subtitle="Track every application as employers review it." actions={<Link href="/internships" className="ui-btn ui-btn-primary">Browse opportunities</Link>} />
    {applied && <p role="status" className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"><Check size={16} aria-hidden="true" />Application submitted. The employer will be in touch through InternBridge.</p>}
    {syncFailed && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Your application was submitted, but your course results could not be synced. Use Sync my profile to try again.</p>}
    {achievementFailed && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Your application was submitted, but your application milestone could not be updated. Contact support if it does not appear.</p>}
    <SyncCard />
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error} <button className="font-semibold underline" onClick={load}>Retry</button></p>}
    {!items && !error && <div className="space-y-3" aria-busy="true">{[0, 1, 2].map(i => <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-100" />)}</div>}
    {items?.length === 0 && <div className="ui-card text-center">
      <p className="font-semibold text-[var(--brand-ink)]">No applications yet</p>
      <p className="mt-1 text-sm text-slate-500">Find an opportunity that fits and apply in a couple of minutes.</p>
    </div>}
    <ul className="space-y-3">
      {items?.map(a => <li key={a.id} className="ui-card space-y-4">
        <div className="flex items-start gap-3">
          <CompanyMark name={a.company} />
          <div className="min-w-0 flex-1">
            <Link href={`/internships/${a.opportunityId}`} className="font-semibold text-[var(--brand-ink)] hover:underline">{a.title}</Link>
            <p className="text-sm text-slate-500">{a.company} · Applied {new Date(a.createdAt.includes("T") ? a.createdAt : `${a.createdAt.replace(" ", "T")}Z`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</p>
          </div>
          <span className={`ui-badge ${statusBadge(a.status)}`}>{LABEL[a.status] ?? a.status}</span>
        </div>
        <Progress status={a.status} />
      </li>)}
    </ul>
  </section>;
}

export default function MyApplicationsPage() {
  return <Suspense fallback={null}><Applications /></Suspense>;
}
