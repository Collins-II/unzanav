"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, ThumbsUp } from "lucide-react";

type Endorsement = { from: string; skillName: string };

export default function SkillEndorsements({ studentId, skills, onEndorsed }: {
  studentId: string;
  skills: { name: string; endorsements?: number }[];
  onEndorsed?: () => void;
}) {
  const [endorsements, setEndorsements] = useState<Endorsement[]>([]);
  const [viewer, setViewer] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [added, setAdded] = useState<string[]>([]);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/endorsements?to=${encodeURIComponent(studentId)}`, { signal, cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load endorsements.");
      if (!signal?.aborted) { setViewer(data.studentId); setEndorsements(data.endorsements); }
    } catch (error) {
      if (!signal?.aborted) setError(error instanceof Error ? error.message : "Could not load endorsements.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  async function endorse(skillName: string) {
    setWorking(true);
    setError("");
    try {
      const response = await fetch("/api/endorsements", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to: studentId, skillName }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not endorse skill.");
      setEndorsements(current => [...current, { from: viewer, skillName }]);
      setAdded(current => [...current, skillName]);
      onEndorsed?.();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not endorse skill.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="space-y-3" aria-busy={working || loading}>
      {error && <div className="flex flex-wrap items-center gap-3"><p role="alert" className="text-sm text-red-700">{error}</p><button type="button" className="ui-btn ui-btn-secondary" onClick={() => void load()}>Reload endorsements</button></div>}
      {loading && <p role="status" className="text-sm text-muted-foreground">Loading endorsements...</p>}
      {skills.length === 0 && <p className="text-sm text-muted-foreground">No skills listed.</p>}
      {skills.map(skill => {
        const endorsed = endorsements.some(item => item.from === viewer && item.skillName === skill.name);
        const count = (skill.endorsements ?? 0) + (added.includes(skill.name) ? 1 : 0);
        return <div key={skill.name} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-background p-4">
          <div className="min-w-0 flex-1">
            <p className="break-words text-sm font-semibold">{skill.name}</p>
            <p className="mt-1 text-xs text-muted-foreground">{count} {count === 1 ? "endorsement" : "endorsements"}</p>
          </div>
          {!loading && !error && viewer && viewer !== studentId && <button type="button" aria-label={`${endorsed ? "Endorsed" : "Endorse"} ${skill.name}`} disabled={working || endorsed} className={`ui-btn ${endorsed ? "ui-btn-secondary" : "ui-btn-primary"}`} onClick={() => void endorse(skill.name)}>
            {endorsed ? <Check size={15} aria-hidden="true" /> : <ThumbsUp size={15} aria-hidden="true" />}{endorsed ? "Endorsed" : "Endorse"}
          </button>}
        </div>;
      })}
    </div>
  );
}
