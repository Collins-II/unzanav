"use client";

import { useCallback, useEffect, useState } from "react";

type Connection = { _id: string; from: string; to: string; status: string };
export default function ConnectionControl({ studentId }: { studentId: string }) {
  const [connection, setConnection] = useState<Connection | null>(null);
  const [viewer, setViewer] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const load = useCallback(async () => {
    const response = await fetch(`/api/connections?with=${encodeURIComponent(studentId)}`, { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load connection.");
    setConnection(data.connections[0] ?? null); setViewer(data.studentId);
  }, [studentId]);
  useEffect(() => { void load().catch(error => setError(error instanceof Error ? error.message : "Could not load connection.")); }, [load]);
  async function submit(action: string) {
    setWorking(true); setError("");
    try {
      const response = await fetch("/api/connections", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(action === "request" ? { action, to: studentId } : { action, id: connection?._id }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update connection.");
      await load();
    } catch (error) { setError(error instanceof Error ? error.message : "Could not update connection."); }
    finally { setWorking(false); }
  }
  if (!viewer && !error) return null;
  if (viewer === studentId) return null;
  return <div className="space-y-2">
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {!connection && <button disabled={working} className="rounded border px-3 py-2" onClick={() => void submit("request")}>Connect</button>}
    {connection?.status === "pending" && connection.to === viewer && <div className="flex gap-2">
      <button disabled={working} className="rounded border px-3 py-2" onClick={() => void submit("accept")}>Accept request</button>
      <button disabled={working} className="rounded border px-3 py-2" onClick={() => void submit("decline")}>Decline</button>
    </div>}
    {connection?.status === "pending" && connection.from === viewer && <button disabled={working} className="rounded border px-3 py-2" onClick={() => void submit("cancel")}>Cancel request</button>}
    {connection?.status === "connected" && <button disabled={working} className="rounded border px-3 py-2" onClick={() => void submit("remove")}>Remove connection</button>}
    {connection?.status === "blocked" && <p>Connection unavailable.</p>}
  </div>;
}
