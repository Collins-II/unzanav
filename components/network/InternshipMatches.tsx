"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import type { IbOpportunity } from "@/lib/internbridge";
import { CompanyMark } from "@/components/internships/shared";

type Match = { opportunity: IbOpportunity; match: { matched: string[]; requiredCount: number } };
type Result = { recommendations: Match[]; hasSkills: boolean; truncated: boolean };

export default function InternshipMatches() {
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    fetch("/api/recommendations/internships", { cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load skill matches.");
        if (active) setResult(data);
      })
      .catch(error => { if (active) setError(error instanceof Error ? error.message : "Could not load skill matches."); });
    return () => { active = false; };
  }, []);

  if (error) return <MatchShell><p role="alert" className="text-sm text-red-700">{error}</p></MatchShell>;
  if (!result) return null;
  if (!result.hasSkills) {
    return <MatchShell><p className="text-sm text-slate-600">Add skills to your <Link href="/profile" className="font-semibold text-[var(--brand)] underline">profile</Link> to see opportunities that match you.</p></MatchShell>;
  }
  if (result.recommendations.length === 0) return null;
  return <MatchShell>
    <ul className="grid gap-3 md:grid-cols-3">
      {result.recommendations.slice(0, 3).map(({ opportunity, match }) => <li key={opportunity.id}>
        <Link href={`/internships/${opportunity.id}`} className="flex h-full gap-3 rounded-xl border border-[var(--border)] bg-white p-4 transition hover:border-[var(--brand)]">
          <CompanyMark name={opportunity.company} size={38} />
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-[var(--brand-ink)]">{opportunity.title}</span>
            <span className="block truncate text-xs text-slate-500">{opportunity.company}</span>
            <span className="mt-1.5 block text-xs font-medium text-[var(--brand)]">{match.matched.length} of {match.requiredCount} skills match</span>
          </span>
        </Link>
      </li>)}
    </ul>
  </MatchShell>;
}

function MatchShell({ children }: { children: React.ReactNode }) {
  return <section className="mb-8 rounded-2xl border border-[var(--brand-highlight)] bg-[var(--brand-soft)] p-5" aria-labelledby="matches-heading">
    <h2 id="matches-heading" className="mb-3 flex items-center gap-2 text-sm font-bold text-[var(--brand-ink)]"><Sparkles size={16} aria-hidden="true" />Matched to your skills</h2>
    {children}
  </section>;
}
