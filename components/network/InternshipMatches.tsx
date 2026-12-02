"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Match = {
  internship: { _id: string; title: string; location: string; company: { name: string } | null };
  match: { matched: string[]; requiredCount: number };
  academicMatch: "meets" | "below" | "unavailable" | "not-used" | "not-specified";
};
type Result = { recommendations: Match[]; hasSkills: boolean; truncated: boolean; academicOptIn?: boolean; academicAvailable?: boolean };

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

  return <section className="mb-8 rounded-2xl border border-blue-100 bg-white p-6 shadow-sm" aria-labelledby="matches-heading">
    <h2 id="matches-heading" className="text-xl font-bold text-slate-900">Matches for your skills</h2>
    <p className="mt-1 text-sm text-slate-600">Based on exact skill names. With your separate consent, a verified C.A can break ties against employer-stated minimums. Demographic data is never used.</p>
    {error ? <p role="alert" className="mt-4 text-red-700">{error}</p> : !result ? <p className="mt-4 text-slate-600">Loading matches...</p> : <>
      {!result.hasSkills && <p className="mt-4 text-slate-600">Add skills to your <Link href="/profile" className="text-blue-700 underline">profile</Link> to see matches.</p>}
      {result.hasSkills && result.recommendations.length === 0 && <p className="mt-4 text-slate-600">No matching required skills found in current listings.</p>}
      {result.academicOptIn && !result.academicAvailable && <p className="mt-4 text-sm text-slate-600">No verified C.A is available for matching; skills alone are used.</p>}
      {result.recommendations.length > 0 && <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {result.recommendations.map(({ internship, match, academicMatch }) => <li key={internship._id} className="rounded-xl border border-slate-200 p-4">
          <Link href={`/internships/${internship._id}`} className="font-semibold text-blue-700 hover:underline">{internship.title}</Link>
          <p className="text-sm text-slate-600">{internship.company?.name ?? "Company unavailable"} · {internship.location}</p>
          <p className="mt-2 text-sm text-slate-700">{match.matched.length} of {match.requiredCount} required skills match: {match.matched.join(", ")}</p>
          {academicMatch === "meets" && <p className="text-sm text-slate-600">Your verified C.A meets the stated minimum.</p>}
          {academicMatch === "below" && <p className="text-sm text-slate-600">Your verified C.A is below the stated minimum; you can still review the opportunity.</p>}
        </li>)}
      </ul>}
      {result.truncated && <p className="mt-3 text-xs text-slate-600">Matches use the 500 most recent open listings; browse all opportunities below.</p>}
    </>}
  </section>;
}
