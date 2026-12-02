"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";

type Connection = { _id: string; from: string; to: string; status: string; message?: string };
export default function ConnectionsPage() {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [studentId, setStudentId] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const load = useCallback(async () => {
    const response = await fetch("/api/connections", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load connections.");
    setConnections(data.connections); setStudentId(data.studentId);
  }, []);
  useEffect(() => { void load().catch(error => setError(error instanceof Error ? error.message : "Could not load connections.")); }, [load]);
  async function update(id: string, action: string) {
    setWorking(true); setError("");
    try {
      const response = await fetch("/api/connections", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update connection.");
      await load();
    } catch (error) { setError(error instanceof Error ? error.message : "Could not update connection."); }
    finally { setWorking(false); }
  }
  return <section className="student-feature space-y-4">
    <PageHeader eyebrow="Your community" title="Connections" subtitle="Keep in touch with the students in your network." actions={<Link className="primary-button" href="/students">Find students</Link>} />
    <p className="text-slate-500">Showing up to 100 recent connections.</p>
    {error && <p role="alert" className="rounded bg-red-50 p-3 text-red-800">{error}</p>}
    {connections.map(connection => <article key={connection._id} className="space-y-2 rounded border p-4">
      <p><Link className="font-semibold text-green-700 hover:underline" href={`/students/${encodeURIComponent(connection.from === studentId ? connection.to : connection.from)}`}>{connection.from === studentId ? connection.to : connection.from}</Link> · {connection.status}</p>
      {connection.message && <p>{connection.message}</p>}
      {connection.status === "pending" && connection.to === studentId && <div className="flex gap-2">
        <button disabled={working} className="rounded border px-3 py-2" onClick={() => void update(connection._id, "accept")}>Accept</button>
        <button disabled={working} className="rounded border px-3 py-2" onClick={() => void update(connection._id, "decline")}>Decline</button>
      </div>}
      {connection.status === "pending" && connection.from === studentId && <button disabled={working} className="rounded border px-3 py-2" onClick={() => void update(connection._id, "cancel")}>Cancel</button>}
      {connection.status === "connected" && <button disabled={working} className="rounded border px-3 py-2" onClick={() => void update(connection._id, "remove")}>Remove</button>}
    </article>)}
  </section>;
}
