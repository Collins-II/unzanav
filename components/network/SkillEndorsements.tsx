"use client";

import { useEffect, useState } from "react";

type Endorsement = { from: string; skillName: string };
export default function SkillEndorsements({ studentId, skills }: { studentId: string; skills: { name: string; endorsements?: number }[] }) {
  const [endorsements, setEndorsements] = useState<Endorsement[]>([]);
  const [viewer, setViewer] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const [added, setAdded] = useState<string[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`/api/endorsements?to=${encodeURIComponent(studentId)}`, { signal: controller.signal, cache: "no-store" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load endorsements.");
        setViewer(data.studentId); setEndorsements(data.endorsements);
      } catch (error) { if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Could not load endorsements."); }
    }
    void load();
    return () => controller.abort();
  }, [studentId]);
  async function endorse(skillName: string) {
    setWorking(true); setError("");
    try {
      const response = await fetch("/api/endorsements", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to: studentId, skillName }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not endorse skill.");
      setEndorsements(current => [...current, { from: viewer, skillName }]);
      setAdded(current => [...current, skillName]);
    } catch (error) { setError(error instanceof Error ? error.message : "Could not endorse skill."); }
    finally { setWorking(false); }
  }
  return <div className="space-y-2">
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {skills.length === 0 && <p>No skills added yet.</p>}
    {skills.map(skill => <div key={skill.name} className="flex items-center gap-2">
      <span>{skill.name} · {(skill.endorsements ?? 0) + (added.includes(skill.name) ? 1 : 0)} endorsements</span>
      {viewer && viewer !== studentId && <button disabled={working || endorsements.some(item => item.from === viewer && item.skillName === skill.name)} className="rounded border px-2 py-1 disabled:opacity-50" onClick={() => void endorse(skill.name)}>Endorse</button>}
    </div>)}
  </div>;
}
