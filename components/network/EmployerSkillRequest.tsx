"use client";

import { useState } from "react";

export default function EmployerSkillRequest({ applicationId }: { applicationId: string }) {
  const [skill, setSkill] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/employer/skill-attestations", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId, skillName: skill }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not request verification.");
      setSkill(""); setMessage("Sent to the student for approval.");
    } catch (error) { setError(error instanceof Error ? error.message : "Could not request verification."); }
    finally { setBusy(false); }
  }
  return <details className="mt-3 rounded border p-3">
    <summary className="cursor-pointer font-medium">Verify a skill</summary>
    <p className="mt-2 text-sm text-slate-600">The student decides whether to publish your verification.</p>
    <form className="mt-2 flex flex-wrap gap-2" onSubmit={submit}>
      <label className="flex-1">Skill name<input required maxLength={100} value={skill} onChange={event => setSkill(event.target.value)} className="block w-full rounded border p-2" /></label>
      <button disabled={busy} className="self-end rounded bg-emerald-700 px-4 py-2 text-white disabled:opacity-50">Send for approval</button>
    </form>
    {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
    {message && <p role="status" className="mt-2 text-green-700">{message}</p>}
  </details>;
}
