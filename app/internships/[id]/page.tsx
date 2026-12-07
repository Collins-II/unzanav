"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarClock, MapPin, ShieldCheck, Wallet } from "lucide-react";
import type { IbOpportunity } from "@/lib/internbridge";
import { PageHeader } from "@/components/ui/PageHeader";
import { CompanyMark, MODE_LABELS, TYPE_LABELS, deadlineLabel } from "@/components/internships/shared";

export default function OpportunityDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [item, setItem] = useState<IbOpportunity | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/internships/${id}`, { signal: controller.signal, cache: "no-store" })
      .then(async res => {
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(res.status === 404 ? "This opportunity is closed or no longer available." : data.error || "Could not load this opportunity.");
        setItem(data.data);
      })
      .catch(err => { if (!controller.signal.aborted) setLoadError(err instanceof Error ? err.message : "Could not load this opportunity."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id]);

  async function apply(e: React.FormEvent) {
    e.preventDefault();
    setApplying(true); setApplyError("");
    try {
      const res = await fetch("/api/applications", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opportunityId: Number(id), coverLetter: note }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(res.status === 409 ? "You have already applied to this opportunity." : data.error || "Could not submit your application.");
      const params = new URLSearchParams({ applied: "1" });
      if (data.warnings?.includes("performance_sync_failed")) params.set("sync", "failed");
      if (data.warnings?.includes("achievement_update_failed")) params.set("achievement", "failed");
      router.push(`/my-applications?${params}`);
    } catch (err) {
      setApplyError(err instanceof Error ? err.message : "Could not submit your application.");
    } finally { setApplying(false); }
  }

  if (loading) return <section className="student-feature mx-auto max-w-4xl px-4 py-8"><div className="h-72 animate-pulse rounded-2xl bg-slate-100" aria-busy="true" /></section>;
  if (!item) return <section className="student-feature mx-auto max-w-4xl space-y-4 px-4 py-8">
    <PageHeader eyebrow="Careers" title="Opportunity unavailable" backHref="/internships" subtitle={loadError} />
    <Link href="/internships" className="ui-btn ui-btn-primary">Browse opportunities</Link>
  </section>;

  const closed = deadlineLabel(item.deadline) === "Closed";
  return <section className="student-feature mx-auto max-w-5xl space-y-6 px-4 py-8">
    <PageHeader eyebrow={TYPE_LABELS[item.type] ?? item.type} title={item.title} backHref="/internships" subtitle={`${item.company} · ${item.industry}`} />
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <article className="ui-card space-y-6">
        <div className="flex items-center gap-3"><CompanyMark name={item.company} size={52} />
          <div><p className="font-semibold text-[var(--brand-ink)]">{item.company}</p><p className="text-sm text-slate-500">{item.industry}</p></div></div>
        <div>
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-slate-500">About the role</h2>
          <p className="whitespace-pre-wrap leading-relaxed text-slate-700">{item.description}</p>
        </div>
        {item.skills.length > 0 && <div>
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-slate-500">Skills they look for</h2>
          <div className="flex flex-wrap gap-2">{item.skills.map(s => <span key={s} className="ui-badge ui-badge-success normal-case">{s}</span>)}</div>
        </div>}
      </article>

      <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        <div className="ui-card space-y-3 text-sm text-slate-700">
          {item.location && <p className="flex items-center gap-2"><MapPin size={15} aria-hidden="true" />{item.location} · {MODE_LABELS[item.workMode] ?? item.workMode}</p>}
          {item.stipend && <p className="flex items-center gap-2"><Wallet size={15} aria-hidden="true" />{item.stipend}</p>}
          <p className="flex items-center gap-2"><CalendarClock size={15} aria-hidden="true" />{deadlineLabel(item.deadline)}</p>
          {!open && <button className="ui-btn ui-btn-primary w-full" disabled={closed} onClick={() => setOpen(true)}>{closed ? "Applications closed" : "Apply now"}</button>}
        </div>

        {open && <form onSubmit={apply} className="ui-card space-y-3">
          <h2 className="font-semibold text-[var(--brand-ink)]">Apply to {item.company}</h2>
          {applyError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{applyError}</p>}
          <label className="block text-sm font-medium text-slate-700">Why are you a good fit?
            <textarea className="ui-input mt-1 h-32" maxLength={2000} value={note} onChange={e => setNote(e.target.value)} placeholder="A few lines about your interest and relevant experience" />
          </label>
          <p className="flex gap-2 rounded-lg bg-[var(--brand-soft)] p-3 text-xs leading-relaxed text-[var(--brand-ink)]">
            <ShieldCheck size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            <span>The recruiter receives your name, email, programme and skills. Academic results are sent when sharing is enabled in <Link href="/academic" className="font-semibold underline">Academic results</Link>. Turning sharing off does not currently remove results already sent to InternBridge.</span>
          </p>
          <div className="flex gap-2">
            <button className="ui-btn ui-btn-primary flex-1" disabled={applying}>{applying ? "Submitting…" : "Submit application"}</button>
            <button type="button" className="ui-btn ui-btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </form>}
      </aside>
    </div>
  </section>;
}
