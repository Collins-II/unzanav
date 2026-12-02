"use client";

import { useState } from "react";

type Referral = { _id: string; alumni: { name: string }; recommendation: string };

export default function EmployerReferrals({ applicationId }: { applicationId: string }) {
  const [referrals, setReferrals] = useState<Referral[] | null>(null);
  const [error, setError] = useState("");
  async function load() {
    setError("");
    try {
      const response = await fetch(`/api/alumni/referrals/employer?applicationId=${applicationId}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load referrals.");
      setReferrals(data.referrals);
    } catch (error) { setError(error instanceof Error ? error.message : "Could not load referrals."); }
  }
  return <div>
    <button className="rounded border px-3 py-2" onClick={() => void load()}>Load alumni referrals</button>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {referrals?.length === 0 && <p>No referrals available.</p>}
    {referrals?.map(referral => <div key={referral._id} className="mt-2"><strong>{referral.alumni.name}</strong><p className="whitespace-pre-wrap">{referral.recommendation}</p></div>)}
  </div>;
}
