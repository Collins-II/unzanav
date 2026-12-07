"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import type { IbOpportunity } from "@/lib/internbridge";
import { PageHeader } from "@/components/ui/PageHeader";
import InternshipMatches from "@/components/network/InternshipMatches";
import { MODE_LABELS, OpportunityCard, TYPE_LABELS } from "@/components/internships/shared";

const LIMIT = 12;

export default function InternshipsPage() {
  const [items, setItems] = useState<IbOpportunity[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ search: "", type: "", workMode: "" });
  const [query, setQuery] = useState(filters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => { setPage(1); setQuery(filters); }, 300);
    return () => clearTimeout(timer);
  }, [filters]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page), limit: String(LIMIT) });
    if (query.search) params.set("search", query.search);
    if (query.type) params.set("type", query.type);
    if (query.workMode) params.set("workMode", query.workMode);
    setLoading(true); setError("");
    fetch(`/api/internships?${params}`, { signal: controller.signal, cache: "no-store" })
      .then(async res => {
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error || "Could not load opportunities.");
        setItems(data.data); setTotal(data.pagination.total);
      })
      .catch(err => { if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Could not load opportunities."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [query, page]);

  const pages = Math.max(1, Math.ceil(total / LIMIT));
  return <section className="student-feature mx-auto max-w-6xl space-y-6 px-4 py-8">
    <PageHeader eyebrow="Careers · via InternBridge" title="Opportunities"
      subtitle="Internships, attachments and graduate programmes from employers on InternBridge. Companies manage their own listings." />
    <InternshipMatches />
    <form role="search" className="grid gap-3 md:grid-cols-[1fr_200px_160px]" onSubmit={e => e.preventDefault()}>
      <label className="relative block">
        <span className="sr-only">Search opportunities</span>
        <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className="ui-input ui-input-icon" placeholder="Search by role, company, skill or location" value={filters.search}
          onChange={e => setFilters({ ...filters, search: e.target.value })} />
      </label>
      <label><span className="sr-only">Opportunity type</span>
        <select className="ui-input" value={filters.type} onChange={e => setFilters({ ...filters, type: e.target.value })}>
          <option value="">All types</option>
          {Object.entries(TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
      <label><span className="sr-only">Work mode</span>
        <select className="ui-input" value={filters.workMode} onChange={e => setFilters({ ...filters, workMode: e.target.value })}>
          <option value="">Any mode</option>
          {Object.entries(MODE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
    </form>

    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
    {loading ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
      {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-48 animate-pulse rounded-2xl bg-slate-100" />)}
    </div> : error ? null : items.length === 0 ? <div className="ui-card text-center">
      <p className="font-semibold text-[var(--brand-ink)]">No opportunities match your search</p>
      <p className="mt-1 text-sm text-slate-500">Try different keywords or clear the filters. New roles are posted regularly.</p>
    </div> : <>
      <p className="text-sm text-slate-500" role="status">{total} open {total === 1 ? "opportunity" : "opportunities"}</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(o => <OpportunityCard key={o.id} opportunity={o} />)}
      </div>
    </>}

    {pages > 1 && <nav className="flex items-center justify-center gap-3" aria-label="Pagination">
      <button className="ui-btn ui-btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
      <span className="text-sm text-slate-600">Page {page} of {pages}</span>
      <button className="ui-btn ui-btn-secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
    </nav>}
  </section>;
}
