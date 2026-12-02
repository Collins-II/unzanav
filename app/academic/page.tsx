"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";

type Result = {
  courseCode: string;
  courseName: string;
  academicYear: string;
  semester: string;
  grade: string;
  mark: string;
  releasedAt: string;
};

export default function AcademicResultsPage() {
  const [data, setData] = useState<{ results: Result[]; hasMore: boolean } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const response = await fetch("/api/academic", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load academic results.");
        if (!cancelled) setData(result);
      } catch (error) {
        if (!cancelled) setError(error instanceof Error ? error.message : "Could not load academic results.");
      }
    }
    void load();
    return () => { cancelled = true; };
  }, []);

  return <div className="portal-content">
    <PageHeader eyebrow="Your academics" title="Academic results" subtitle="Your privately released course results, as recorded by the university." />
    <section className="app-panel" aria-labelledby="results-heading">
      <div className="panel-heading"><div><h2 id="results-heading">Released results</h2><p>Only you can see these results. Contact the university if a result needs correction.</p></div></div>
      {error && <p role="alert" className="m-5 rounded bg-red-50 p-3 text-red-800">{error}</p>}
      {!data && !error && <p role="status" className="p-5">Loading results...</p>}
      {data && data.results.length === 0 && <div className="empty-state"><h3>No results released yet</h3><p>Results will appear here after an administrator reviews and releases them.</p></div>}
      {data && data.results.length > 0 && <div className="table-scroll"><table className="app-table">
        <thead><tr><th>Course</th><th>Academic year</th><th>Semester</th><th>Grade</th><th>Mark</th></tr></thead>
        <tbody>{data.results.map(result => <tr key={JSON.stringify([result.courseCode, result.academicYear, result.semester])}>
          <td><strong>{result.courseCode}</strong><small>{result.courseName}</small></td>
          <td>{result.academicYear}</td><td>{result.semester}</td><td>{result.grade}</td><td>{result.mark || "—"}</td>
        </tr>)}</tbody>
      </table></div>}
      {data?.hasMore && <p className="p-5 text-sm text-slate-600">Showing 500 results. Contact the university for older results.</p>}
    </section>
    <p className="mt-4 text-sm text-slate-600">Results are not an official transcript. C.A is managed separately on your <Link href="/profile" className="font-semibold text-green-700 underline">profile</Link>.</p>
  </div>;
}
