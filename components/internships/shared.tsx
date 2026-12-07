import Link from "next/link";
import { ArrowUpRight, Building2, CalendarClock, MapPin, Wallet } from "lucide-react";
import type { IbOpportunity } from "@/lib/internbridge";

export const TYPE_LABELS: Record<string, string> = {
  internship: "Internship",
  "graduate-program": "Graduate programme",
  attachment: "Industrial attachment",
  "part-time": "Part-time",
};
export const MODE_LABELS: Record<string, string> = { onsite: "On-site", hybrid: "Hybrid", remote: "Remote" };

export const deadlineLabel = (deadline: string | null) => {
  if (!deadline) return "Rolling applications";
  const days = Math.ceil((new Date(`${deadline}T23:59:59`).getTime() - Date.now()) / 86_400_000);
  if (days < 0) return "Closed";
  if (days === 0) return "Closes today";
  if (days <= 14) return `${days} day${days === 1 ? "" : "s"} left`;
  return `Apply by ${new Date(`${deadline}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`;
};

export function CompanyMark({ name, size = 44 }: { name: string; size?: number }) {
  return <span aria-hidden="true" style={{ width: size, height: size }}
    className="grid shrink-0 place-items-center rounded-xl bg-[var(--brand-soft)] text-sm font-bold text-[var(--brand-ink)]">
    {name.split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase() || <Building2 size={18} />}
  </span>;
}

export function OpportunityCard({ opportunity: o }: { opportunity: IbOpportunity }) {
  return <Link href={`/internships/${o.id}`}
    className="ui-card group flex h-full flex-col gap-4 transition hover:-translate-y-0.5 hover:border-[var(--brand)] hover:shadow-md">
    <div className="flex items-start gap-3">
      <CompanyMark name={o.company} />
      <div className="min-w-0 flex-1">
        <h3 className="text-base font-semibold leading-snug text-[var(--brand-ink)]">{o.title}</h3>
        <p className="truncate text-sm text-slate-500">{o.company} · {o.industry}</p>
      </div>
      <ArrowUpRight size={18} aria-hidden="true" className="shrink-0 text-slate-300 transition group-hover:text-[var(--brand)]" />
    </div>
    <div className="flex flex-wrap gap-2">
      <span className="ui-badge ui-badge-success">{TYPE_LABELS[o.type] ?? o.type}</span>
      <span className="ui-badge ui-badge-neutral">{MODE_LABELS[o.workMode] ?? o.workMode}</span>
    </div>
    <ul className="space-y-1.5 text-sm text-slate-600">
      {o.location && <li className="flex items-center gap-2"><MapPin size={14} aria-hidden="true" />{o.location}</li>}
      {o.stipend && <li className="flex items-center gap-2"><Wallet size={14} aria-hidden="true" />{o.stipend}</li>}
      <li className="flex items-center gap-2"><CalendarClock size={14} aria-hidden="true" />{deadlineLabel(o.deadline)}</li>
    </ul>
    {o.skills.length > 0 && <div className="mt-auto flex flex-wrap gap-1.5 border-t border-[var(--border)] pt-3">
      {o.skills.slice(0, 4).map(skill => <span key={skill} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{skill}</span>)}
      {o.skills.length > 4 && <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-500">+{o.skills.length - 4}</span>}
    </div>}
  </Link>;
}

export const STATUS_STEPS = ["applied", "reviewing", "shortlisted", "interview", "offered"] as const;

export function statusBadge(status: string) {
  if (status === "offered") return "ui-badge-success";
  if (status === "rejected") return "ui-badge-danger";
  if (status === "applied") return "ui-badge-neutral";
  return "ui-badge-warning";
}
