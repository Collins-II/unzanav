"use client";

import { useEffect, useState } from "react";

type AcademicData = {
  record: { cumulativeAverage: number; verificationDate: string } | null;
  sharing: boolean;
};

export default function ImportedAcademic() {
  const [data, setData] = useState<AcademicData | null>(null);
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const response = await fetch("/api/profile/imported-academic", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load your academic record.");
        if (!cancelled) setData(result);
      } catch (error) {
        if (!cancelled) setError(error instanceof Error ? error.message : "Could not load your academic record.");
      }
    }
    void load();
    return () => { cancelled = true; };
  }, []);

  async function update(sharing: boolean) {
    setWorking(true);
    setError("");
    try {
      const response = await fetch("/api/profile/imported-academic", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sharing }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update sharing.");
      setData(current => current ? { ...current, sharing: result.sharing } : current);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not update sharing.");
    } finally { setWorking(false); }
  }

  return <section className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4" aria-labelledby="imported-academic-heading">
    <h2 id="imported-academic-heading" className="font-semibold text-emerald-950">Administrator-imported C.A</h2>
    {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    {!data && !error && <p className="mt-2 text-sm text-slate-600">Loading academic record...</p>}
    {data && <>
      <p className="mt-2 text-sm text-slate-700">{data.record
        ? `C.A: ${data.record.cumulativeAverage.toFixed(2)} · Imported ${new Date(data.record.verificationDate).toLocaleDateString()}`
        : "No administrator-imported C.A is available yet."}</p>
      <p className="mt-2 text-sm text-slate-600">An administrator records this value after checking a source; it is not independently verified by the platform.</p>
      <label className="mt-3 flex items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" className="mt-1" checked={data.sharing} disabled={working || (!data.record && !data.sharing)} onChange={event => void update(event.target.checked)} />
        <span>Share my current and future imported C.A with people who can view my profile. I can withdraw this consent at any time. This does not add it to search or leaderboards.</span>
      </label>
    </>}
  </section>;
}
