"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";

type Kind = "graduate" | "bursary" | "resource";
type Row = { _id: string; title: string; description: string; organization?: string; eligibility?: string; url: string; deadline?: string; courseCode?: string; courseName?: string };
type Result = { rows: Row[]; hasMore: boolean };
function safeUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

export function ContentDirectory({ resources = false }: { resources?: boolean }) {
  const [kind, setKind] = useState<Kind>(resources ? "resource" : "graduate");
  const [page, setPage] = useState(1);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ kind, page: String(page), ...(search ? { q: search } : {}) });
    fetch(`/api/campus-content?${params}`, { signal: controller.signal, cache: "no-store" }).then(async response => {
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Could not load content.");
      return body as Result;
    }).then(data => { setResult(data); setError(""); }).catch(error => {
      if (!controller.signal.aborted) { setResult(null); setError(error instanceof Error ? error.message : "Could not load content."); }
    });
    return () => controller.abort();
  }, [kind, page, search, attempt]);

  function changeKind(next: Kind) {
    if (next === kind && page === 1) return;
    setResult(null); setError(""); setPage(1); setKind(next);
  }
  return <div className="portal-content">
    <PageHeader title={resources ? "Exam-prep resource hubs" : "Graduate opportunities & bursaries"}
      subtitle={resources ? "Explore course-organized links curated by campus administrators." : "Explore opportunities published by campus administrators and apply through the provider."} />
    {resources ? <form className="mb-5 flex flex-wrap gap-2" onSubmit={event => {
      event.preventDefault();
      const next = input.trim();
      if (next !== search || page !== 1) { setResult(null); setError(""); setPage(1); setSearch(next); }
    }}>
      <label className="sr-only" htmlFor="course-search">Search course code or name</label>
      <input id="course-search" maxLength={100} value={input} onChange={event => setInput(event.target.value)} placeholder="Search course code or name" className="min-w-60 flex-1 rounded border border-slate-300 bg-white px-3 py-2" />
      <button className="primary-button">Search courses</button>
    </form> : <div className="mb-5 flex flex-wrap gap-2">
      <button type="button" aria-pressed={kind === "graduate"} className={kind === "graduate" ? "primary-button" : "secondary-button"} onClick={() => changeKind("graduate")}>Graduate opportunities</button>
      <button type="button" aria-pressed={kind === "bursary"} className={kind === "bursary" ? "primary-button" : "secondary-button"} onClick={() => changeKind("bursary")}>Bursaries</button>
      <Link href="/internships" className="secondary-button">Internships</Link>
    </div>}
    {!resources && <p className="mb-4 text-sm text-slate-600">Applications are handled by each provider outside UNZA Navigator; application progress is not tracked here. Confirm eligibility and deadlines with the provider.</p>}
    {error && <p role="alert" className="rounded border border-red-200 bg-red-50 p-4 text-red-800">{error}</p>}
    {error && <button type="button" className="secondary-button mt-3" onClick={() => { setError(""); setAttempt(value => value + 1); }}>Retry loading</button>}
    {!result && !error && <p role="status">Loading...</p>}
    {result && <>
      {result.rows.length === 0 && <p className="app-panel p-5">No published {resources ? "resources" : "opportunities"} found.</p>}
      <div className="space-y-3">{result.rows.map(row => {
        const href = safeUrl(row.url);
        return <article key={row._id} className="app-panel space-y-2 p-5">
          {row.courseCode && <p className="text-sm font-semibold text-emerald-700">{row.courseCode} · {row.courseName}</p>}
          <h2 className="text-lg font-bold text-slate-900">{row.title}</h2>
          {row.organization && <p className="text-sm font-medium">{row.organization}</p>}
          <p className="whitespace-pre-wrap text-sm text-slate-700">{row.description}</p>
          {row.eligibility && <p className="whitespace-pre-wrap text-sm"><strong>Eligibility:</strong> {row.eligibility}</p>}
          {row.deadline && <p className="text-sm"><strong>Deadline:</strong> {new Date(row.deadline).toLocaleString()}</p>}
          {href ? <a href={href} target="_blank" rel="noopener noreferrer" className="inline-block text-sm font-semibold text-emerald-700 underline">{resources ? "Open resource" : "Apply on provider website"} (opens a new tab)</a>
            : <p role="alert" className="text-sm text-red-700">This link is invalid. Please contact campus staff.</p>}
        </article>;
      })}</div>
      <div className="mt-5 flex items-center gap-3"><button type="button" disabled={page === 1} className="secondary-button disabled:opacity-50" onClick={() => { setResult(null); setPage(page - 1); }}>Previous</button><span>Page {page}</span>
        <button type="button" disabled={!result.hasMore} className="secondary-button disabled:opacity-50" onClick={() => { setResult(null); setPage(page + 1); }}>Next</button></div>
    </>}
  </div>;
}
