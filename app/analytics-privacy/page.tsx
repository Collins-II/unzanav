"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";

type Consent = { ageBand: string; expiresAt: string };
export default function AnalyticsPrivacy() {
  const [consent, setConsent] = useState<Consent | null>(null);
  const [ageBand, setAgeBand] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [working, setWorking] = useState(false);
  const load = useCallback(async () => {
    const response = await fetch("/api/demographic-consent", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load analytics consent.");
    setConsent(data.consent); setAgeBand(data.consent?.ageBand ?? "");
  }, []);
  useEffect(() => { void load().catch(error => setError(error instanceof Error ? error.message : "Could not load analytics consent.")); }, [load]);
  async function submit(action: "consent" | "withdraw") {
    setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/demographic-consent", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(action === "consent" ? { action, ageBand } : { action }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update analytics consent.");
      await load(); setNotice(action === "consent" ? "Consent saved." : "Consent withdrawn and your analytics age band deleted.");
    } catch (error) { setError(error instanceof Error ? error.message : "Could not update analytics consent."); }
    finally { setWorking(false); }
  }
  return <section className="student-feature space-y-4">
    <PageHeader eyebrow="Your account" title="Analytics privacy" subtitle="Choose how your information contributes to platform insights." />
    <p>Optional: share a broad age band for administrators to assess platform participation. Employers cannot view this information and it is not used in hiring. No gender, disability or ethnicity information is requested.</p>
    <p>Your selection is stored linked to your account and is accessible to database operators. The admin report shows grouped ranges only for bands with at least 10 participants. Grouping reduces, but does not eliminate, re-identification risk. Consent lasts 365 days; after expiry your data is excluded and scheduled for automatic deletion. You can withdraw at any time, which deletes this record, but cannot undo reports already viewed or copied.</p>
    {error && <p role="alert" className="rounded bg-red-50 p-3 text-red-800">{error}</p>}
    {notice && <p role="status" className="rounded bg-green-50 p-3 text-green-800">{notice}</p>}
    <p>{consent ? `Consent expires ${new Date(consent.expiresAt).toLocaleDateString()}.` : "You have not opted in."}</p>
    <form className="space-y-3 rounded border p-4" onSubmit={event => { event.preventDefault(); void submit("consent"); }}>
      <label className="block">Age band
        <select required value={ageBand} onChange={event => setAgeBand(event.target.value)} className="block w-full rounded border p-2">
          <option value="">Select an age band</option>
          {["under-18", "18-24", "25-34", "35+"].map(band => <option key={band} value={band}>{band}</option>)}
        </select>
      </label>
      <button disabled={working} className="rounded border px-3 py-2">Consent to analytics use for 365 days</button>
    </form>
    {consent && <button disabled={working} className="rounded border px-3 py-2" onClick={() => void submit("withdraw")}>Withdraw consent and delete age band</button>}
  </section>;
}
