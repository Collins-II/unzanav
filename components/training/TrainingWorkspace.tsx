"use client";

import { useCallback, useEffect, useState } from "react";

type Workshop = {
  _id: string; title: string; description: string; location: string; startsAt: string; capacity: number; status: string;
  company?: { name: string }; enrolled?: boolean; attendeeCount?: number; attendees?: { _id: string; name: string }[];
  certificates?: { user: string }[]; certificateIssued?: boolean;
};
const input = "w-full rounded border p-2";
const initial = { title: "", description: "", location: "", startsAt: "", capacity: 20 };

export default function TrainingWorkspace({ employer = false }: { employer?: boolean }) {
  const [workshops, setWorkshops] = useState<Workshop[] | null>(null);
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [working, setWorking] = useState(false);
  const load = useCallback(async () => {
    const response = await fetch("/api/training", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not load training.");
    setWorkshops(result.workshops);
  }, []);
  useEffect(() => { void load().catch(error => setError(error instanceof Error ? error.message : "Could not load training.")); }, [load]);
  async function submit(body: object) {
    setWorking(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/training", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update training.");
      await load(); setNotice("Changes saved."); return true;
    } catch (error) { setError(error instanceof Error ? error.message : "Could not update training."); return false; }
    finally { setWorking(false); }
  }
  async function downloadCertificate(id: string) {
    setWorking(true); setError("");
    try {
      const response = await fetch(`/api/training/certificate/${id}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load certificate.");
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ orientation: "landscape" });
      const certificate = result.certificate;
      pdf.setFontSize(24);
      pdf.text("Certificate of Attendance", 148, 35, { align: "center" });
      pdf.setFontSize(14);
      const lines = pdf.splitTextToSize(`${certificate.student} attended ${certificate.workshop}, presented by ${certificate.company}.`, 240);
      pdf.text(lines, 148, 65, { align: "center" });
      pdf.setFontSize(11);
      pdf.text(`Workshop: ${new Date(certificate.startsAt).toLocaleDateString()}  |  Issued: ${new Date(certificate.issuedAt).toLocaleDateString()}`, 148, 110, { align: "center" });
      pdf.text(`Certificate ID: ${certificate.id}`, 148, 120, { align: "center" });
      pdf.save(`training-certificate-${certificate.id}.pdf`);
    } catch (error) { setError(error instanceof Error ? error.message : "Could not download certificate."); }
    finally { setWorking(false); }
  }
  return <section className="space-y-4">
    <h2 className="text-xl font-semibold">{employer ? "Company training" : "Training and workshops"}</h2>
    {error && <p role="alert" className="rounded bg-red-50 p-3 text-red-800">{error}</p>}
    {notice && <p role="status" className="rounded bg-green-50 p-3 text-green-800">{notice}</p>}
    {employer && <form className="space-y-2 rounded border p-4" onSubmit={async event => {
      event.preventDefault();
      if (await submit({ action: "create", ...draft, startsAt: new Date(draft.startsAt).toISOString() })) setDraft(initial);
    }}>
      <h3 className="font-semibold">Create a workshop</h3>
      <label className="block">Title<input className={input} required maxLength={200} value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })} /></label>
      <label className="block">Description<textarea className={input} required maxLength={5000} value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })} /></label>
      <label className="block">Location or meeting details<input className={input} required maxLength={500} value={draft.location} onChange={event => setDraft({ ...draft, location: event.target.value })} /></label>
      <label className="block">Start (local time)<input className={input} required type="datetime-local" value={draft.startsAt} onChange={event => setDraft({ ...draft, startsAt: event.target.value })} /></label>
      <label className="block">Capacity<input className={input} required type="number" min={1} max={1000} value={draft.capacity} onChange={event => setDraft({ ...draft, capacity: Number(event.target.value) })} /></label>
      <button disabled={working} className="rounded border px-3 py-2">Create workshop</button>
    </form>}
    {workshops?.length === 0 && <p>No workshops available.</p>}
    {workshops?.map(workshop => <article key={workshop._id} className="space-y-2 rounded border p-4">
      <h3 className="font-semibold">{workshop.title}</h3>
      {workshop.company && <p>{workshop.company.name}</p>}
      <p>{new Date(workshop.startsAt).toLocaleString()} · {workshop.location}</p>
      <p className="whitespace-pre-wrap">{workshop.description}</p>
      <p>{workshop.attendees?.length ?? workshop.attendeeCount ?? 0} / {workshop.capacity} enrolled · {workshop.status}</p>
      {employer ? <>
        {workshop.attendees && workshop.attendees.length > 0 && <details><summary>Attendees</summary><ul>{workshop.attendees.map(person => <li key={person._id} className="flex items-center gap-2">
          {person.name}
          {workshop.certificates?.some(certificate => certificate.user === person._id) ? " · Certificate issued" : new Date(workshop.startsAt) <= new Date() &&
            <button disabled={working} className="rounded border px-2 py-1" onClick={() => {
              if (window.confirm(`Confirm ${person.name} attended and issue a certificate?`)) void submit({ action: "issueCertificate", id: workshop._id, studentId: person._id });
            }}>Confirm attendance and issue certificate</button>}
        </li>)}</ul></details>}
        {workshop.status === "open" && <button disabled={working} className="rounded border px-3 py-2" onClick={() => {
          if (window.confirm("Close this workshop? Students will no longer be able to enroll.")) void submit({ action: "close", id: workshop._id });
        }}>Close registration</button>}
      </> : <>
        {new Date(workshop.startsAt) > new Date() && <button disabled={working || (!workshop.enrolled && (workshop.status !== "open" || (workshop.attendeeCount ?? 0) >= workshop.capacity))} className="rounded border px-3 py-2 disabled:opacity-50" onClick={() => void submit({ action: workshop.enrolled ? "leave" : "enroll", id: workshop._id })}>{workshop.enrolled ? "Leave workshop" : "Enroll"}</button>}
        {workshop.certificateIssued && <button disabled={working} className="rounded border px-3 py-2" onClick={() => void downloadCertificate(workshop._id)}>Download attendance certificate</button>}
      </>}
    </article>)}
  </section>;
}
