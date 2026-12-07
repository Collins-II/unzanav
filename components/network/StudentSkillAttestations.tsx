"use client";

import { useCallback, useEffect, useState } from "react";

type Attestation = { _id: string; skillName: string; status: "pending" | "approved" | "declined" | "revoked"; company: { name: string } | null };

export default function StudentSkillAttestations() {
  const [items, setItems] = useState<Attestation[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const response = await fetch("/api/profile/skill-attestations", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load skill verifications.");
    setItems(data.attestations);
  }, []);
  useEffect(() => {
    let active = true;
    fetch("/api/profile/skill-attestations", { cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load skill verifications.");
        if (active) setItems(data.attestations);
      })
      .catch(error => { if (active) setError(error instanceof Error ? error.message : "Could not load skill verifications."); });
    return () => { active = false; };
  }, []);
  async function decide(id: string, action: "approve" | "decline" | "revoke") {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/profile/skill-attestations", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update verification.");
      await load();
    } catch (error) { setError(error instanceof Error ? error.message : "Could not update verification."); }
    finally { setBusy(false); }
  }
  return <section className="rounded-xl border bg-white p-6">
    <h2 className="text-lg font-semibold">Employer skill verifications</h2>
    <p className="mt-1 text-sm text-slate-600">Only approved verifications appear to people who can view your profile. You can withdraw approval.</p>
    {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
    {!items ? <p className="mt-3">Loading verifications...</p> : items.length === 0 ? <p className="mt-3 text-slate-600">No verification requests yet.</p> :
      <ul className="mt-4 space-y-3">{items.map(item => <li key={item._id} className="rounded border p-3">
        <p className="font-medium">{item.skillName} · {item.company?.name ?? "Company unavailable"}</p>
        <p className="text-sm text-slate-600">{item.status}</p>
        <div className="mt-2 flex gap-2">
          {item.status !== "approved" && <button type="button" disabled={busy} onClick={() => void decide(item._id, "approve")} className="rounded bg-emerald-700 px-3 py-1 text-white disabled:opacity-50">Approve publication</button>}
          {item.status === "pending" && <button type="button" disabled={busy} onClick={() => void decide(item._id, "decline")} className="rounded border px-3 py-1 disabled:opacity-50">Decline</button>}
          {item.status === "approved" && <button type="button" disabled={busy} onClick={() => void decide(item._id, "revoke")} className="rounded border px-3 py-1 disabled:opacity-50">Withdraw publication</button>}
        </div>
      </li>)}</ul>}
    {items?.length === 100 && <p className="mt-2 text-xs text-slate-600">Showing the 100 most recent requests.</p>}
  </section>;
}
