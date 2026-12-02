"use client";

import { useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";

export default function CareerAdvisorPage() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setWorking(true); setError(""); setAnswer("");
    try {
      const response = await fetch("/api/career-advisor", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not contact the advisor.");
      setAnswer(data.answer);
    } catch (error) { setError(error instanceof Error ? error.message : "Could not contact the advisor."); }
    finally { setWorking(false); }
  }
  return <section className="student-feature space-y-4">
    <PageHeader eyebrow="Your career" title="AI career advisor" subtitle="A starting point for your next step." />
    <p className="text-slate-600">Ask about career planning, developing skills or preparing for an interview. Your profile is not sent automatically; avoid including sensitive information. AI advice can be inaccurate.</p>
    <form className="space-y-3 rounded border p-4" onSubmit={submit}>
      <label className="block">Your question<textarea className="w-full rounded border p-3" required maxLength={4000} rows={5} value={question} onChange={event => setQuestion(event.target.value)} /></label>
      <button disabled={working} className="rounded bg-emerald-700 px-4 py-2 text-white disabled:opacity-50">{working ? "Thinking..." : "Ask advisor"}</button>
    </form>
    {error && <p role="alert" className="rounded bg-red-50 p-3 text-red-800">{error}</p>}
    {answer && <section aria-label="Advisor response" className="whitespace-pre-wrap rounded border p-4">{answer}</section>}
  </section>;
}
