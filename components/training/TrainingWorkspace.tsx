"use client";

import { useCallback, useEffect, useState } from "react";

type Workshop = {
  _id: string; title: string; description: string; location: string; startsAt: string; capacity: number; status: string;
  company?: { name: string }; enrolled?: boolean; attendeeCount?: number; certificateIssued?: boolean;
};

export default function TrainingWorkspace() {
  const [workshops, setWorkshops] = useState<Workshop[] | null>(null);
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
      await load(); setNotice("Changes saved.");
    } catch (error) { setError(error instanceof Error ? error.message : "Could not update training."); }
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
    <h2 className="text-xl font-semibold">Training and workshops</h2>
    {error && <p role="alert" className="rounded bg-red-50 p-3 text-red-800">{error}</p>}
    {notice && <p role="status" className="rounded bg-green-50 p-3 text-green-800">{notice}</p>}
    {workshops?.length === 0 && <p>No workshops available.</p>}
    {workshops?.map(workshop => <article key={workshop._id} className="space-y-2 rounded border p-4">
      <h3 className="font-semibold">{workshop.title}</h3>
      {workshop.company && <p>{workshop.company.name}</p>}
      <p>{new Date(workshop.startsAt).toLocaleString()} · {workshop.location}</p>
      <p className="whitespace-pre-wrap">{workshop.description}</p>
      <p>{workshop.attendeeCount ?? 0} / {workshop.capacity} enrolled · {workshop.status}</p>
      {new Date(workshop.startsAt) > new Date() && <button disabled={working || (!workshop.enrolled && (workshop.status !== "open" || (workshop.attendeeCount ?? 0) >= workshop.capacity))} className="rounded border px-3 py-2 disabled:opacity-50" onClick={() => void submit({ action: workshop.enrolled ? "leave" : "enroll", id: workshop._id })}>{workshop.enrolled ? "Leave workshop" : "Enroll"}</button>}
      {workshop.certificateIssued && <button disabled={working} className="rounded border px-3 py-2" onClick={() => void downloadCertificate(workshop._id)}>Download attendance certificate</button>}
    </article>)}
  </section>;
}
