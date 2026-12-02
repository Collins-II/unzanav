"use client";

import { useEffect, useState } from "react";

type Sponsor = { _id: string; title: string; description: string; company: { name: string }; endsAt: string };
type Result = { sponsors: Sponsor[]; hasMore: boolean; serverNow: string };

export function Sponsorships({ placement }: { placement: "wayfinding" | "timetable" | "notices" }) {
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function load() {
      try {
        const requestStarted = performance.now();
        const response = await fetch(`/api/sponsorships?placement=${placement}`, { signal: controller.signal, cache: "no-store" });
        const body: Result & { error?: string } = await response.json();
        if (!response.ok) throw new Error(body.error || "Sponsorship information is unavailable.");
        if (controller.signal.aborted) return;
        const elapsed = performance.now() - requestStarted;
        const remaining = (sponsor: Sponsor) => new Date(sponsor.endsAt).getTime() - new Date(body.serverNow).getTime() - elapsed;
        setResult({ ...body, sponsors: body.sponsors.filter(sponsor => remaining(sponsor) > 0) }); setError("");
        const nextEnd = Math.min(...body.sponsors.map(remaining));
        timer = setTimeout(() => { setResult(null); void load(); }, Math.max(1, Math.min(60_000, nextEnd)));
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult(null); setError(error instanceof Error ? error.message : "Sponsorship information is unavailable.");
          timer = setTimeout(() => void load(), 60_000);
        }
      }
    }
    void load();
    return () => { controller.abort(); if (timer) clearTimeout(timer); };
  }, [placement]);
  if (error) return <p role="status" className="mb-3 text-xs text-slate-500">{error}</p>;
  if (!result?.sponsors.length) return null;
  return <aside aria-label="Sponsorship" className="mb-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
    {result.sponsors.map(sponsor => <div key={sponsor._id}>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Sponsored by {sponsor.company.name}</p>
      <p className="font-semibold text-slate-800">{sponsor.title}</p>
      <p className="whitespace-pre-wrap text-sm text-slate-600">{sponsor.description}</p>
    </div>)}
    {result.hasMore && <p className="text-xs text-slate-500">Showing the 10 most recent active sponsors.</p>}
  </aside>;
}
