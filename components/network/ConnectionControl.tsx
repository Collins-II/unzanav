"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Check, Loader2, RefreshCw, UserPlus } from "lucide-react";

export type StudentConnection = { _id: string; from: string; to: string; status: "pending" | "connected" | "blocked" };
type Action = "request" | "accept" | "decline" | "cancel" | "remove";

export function ConnectionActions({ studentId, viewer, connection, onChanged }: {
  studentId: string;
  viewer: string;
  connection: StudentConnection | null;
  onChanged: () => Promise<void>;
}) {
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const [needsRefresh, setNeedsRefresh] = useState(false);

  async function refresh() {
    await onChanged();
    setNeedsRefresh(false);
    setError("");
  }

  async function submit(action?: Action) {
    setWorking(true);
    setError("");
    try {
      if (action) {
        const response = await fetch("/api/connections", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(action === "request" ? { action, to: studentId } : { action, id: connection?._id }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not update connection.");
        setNeedsRefresh(true);
      }
      try {
        await refresh();
      } catch {
        setNeedsRefresh(true);
        setError("Connection updated. Refresh the status before taking another action.");
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not update connection.");
    } finally {
      setWorking(false);
    }
  }

  if (viewer === studentId) return <Link href="/profile" className="ui-btn ui-btn-secondary">Edit my profile</Link>;

  return (
    <div className="space-y-3" aria-busy={working}>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {needsRefresh ? <button type="button" disabled={working} className="ui-btn ui-btn-secondary" onClick={() => void submit()}><RefreshCw size={15} aria-hidden="true" /> Refresh status</button> :
        <div className="flex flex-wrap items-center gap-2">
          {!connection && <button type="button" disabled={working} className="ui-btn ui-btn-primary" onClick={() => void submit("request")}><UserPlus size={16} aria-hidden="true" /> Connect</button>}
          {connection?.status === "pending" && connection.to === viewer && <>
            <button type="button" disabled={working} className="ui-btn ui-btn-primary" onClick={() => void submit("accept")}><Check size={16} aria-hidden="true" /> Accept request</button>
            <button type="button" disabled={working} className="ui-btn ui-btn-secondary" onClick={() => void submit("decline")}>Decline</button>
          </>}
          {connection?.status === "pending" && connection.from === viewer && <button type="button" disabled={working} className="ui-btn ui-btn-secondary" onClick={() => void submit("cancel")}>Cancel request</button>}
          {connection?.status === "connected" && <>
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-800"><Check size={16} aria-hidden="true" /> Connected</span>
            <button type="button" disabled={working} className="ui-btn ui-btn-secondary" onClick={() => void submit("remove")}>Remove connection</button>
          </>}
          {connection?.status === "blocked" && <p className="text-sm text-muted-foreground">Connection unavailable.</p>}
          {working && <Loader2 className="spin text-emerald-700" size={16} aria-label="Updating connection" />}
        </div>}
    </div>
  );
}

export default function ConnectionControl({ studentId, onUpdated }: { studentId: string; onUpdated?: () => Promise<void> }) {
  const [connection, setConnection] = useState<StudentConnection | null>(null);
  const [viewer, setViewer] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (signal?: AbortSignal) => {
    const response = await fetch(`/api/connections?with=${encodeURIComponent(studentId)}`, { cache: "no-store", signal });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load connection.");
    if (!signal?.aborted) {
      setConnection(data.connections[0] ?? null);
      setViewer(data.studentId);
      setError("");
    }
  }, [studentId]);

  const retry = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try { await load(signal); }
    catch (error) { if (!signal?.aborted) setError(error instanceof Error ? error.message : "Could not load connection."); }
    finally { if (!signal?.aborted) setLoading(false); }
  }, [load]);

  useEffect(() => {
    const controller = new AbortController();
    void retry(controller.signal);
    return () => controller.abort();
  }, [retry]);

  if (loading) return <p role="status" className="text-sm text-muted-foreground">Loading connection...</p>;
  if (error) return <div className="space-y-3"><p role="alert" className="text-sm text-red-700">{error}</p><button type="button" className="ui-btn ui-btn-secondary" onClick={() => void retry()}>Try again</button></div>;
  return <ConnectionActions studentId={studentId} viewer={viewer} connection={connection} onChanged={async () => { await load(); await onUpdated?.(); }} />;
}
