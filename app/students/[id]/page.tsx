'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { BriefcaseBusiness, GraduationCap, Network, ThumbsUp, UserRound } from 'lucide-react';
import ConnectionControl from '@/components/network/ConnectionControl';
import SkillEndorsements from '@/components/network/SkillEndorsements';
import { StudentNetworkNav } from '@/components/network/StudentNetworkNav';
import { PageHeader } from '@/components/ui/PageHeader';

interface StudentProfile {
  studentId: string;
  academicInfo?: { cumulativeAverage?: number; academicStanding?: string };
  importedAcademic?: { cumulativeAverage: number; verificationDate: string } | null;
  professionalProfile: { headline?: string; bio?: string };
  skills: { name: string; endorsements?: number }[];
  verifiedSkills?: { _id: string; skillName: string; company: { name: string } | null }[];
  experience: { title: string; company: string; duration?: string; startDate?: string; endDate?: string }[];
  education: { degree?: string; fieldOfStudy?: string; programme?: string; institution: string; graduationDate?: string }[];
  statistics: { connectionsCount: number; endorsementsReceived: number };
}

export default function StudentProfilePage() {
  const { id: studentId } = useParams<{ id: string }>();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async (signal?: AbortSignal) => {
    const response = await fetch(`/api/students/${encodeURIComponent(studentId)}`, { signal, cache: 'no-store' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not load student profile.');
    if (!signal?.aborted) { setProfile(data); setError(''); }
  }, [studentId]);
  const retry = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError('');
    try { await load(signal); }
    catch (error) { if (!signal?.aborted) setError(error instanceof Error ? error.message : 'Could not load student profile.'); }
    finally { if (!signal?.aborted) setLoading(false); }
  }, [load]);

  useEffect(() => {
    const controller = new AbortController();
    void retry(controller.signal);
    return () => controller.abort();
  }, [retry]);

  return <div className="portal-content space-y-6">
    <PageHeader eyebrow="Student community" title="Student profile" subtitle="Profile details, skills and professional connections." backHref="/students" />
    <StudentNetworkNav />
    {loading ? <div className="ui-card"><p role="status" className="text-sm text-muted-foreground">Loading profile...</p></div> : error || !profile ? <section className="ui-card space-y-4">
      <h2 className="font-semibold">Profile unavailable</h2><p role="alert" className="text-sm text-red-700">{error || 'This profile is not available.'}</p>
      <div className="flex flex-wrap gap-3"><button type="button" className="ui-btn ui-btn-secondary" onClick={() => void retry()}>Try again</button><Link href="/students?view=connections" className="ui-btn ui-btn-secondary">My connections</Link></div>
    </section> : <>
      <section className="overflow-hidden rounded-[var(--surface-radius)] border border-emerald-200 bg-card">
        <div className="h-2 bg-emerald-700" />
        <div className="flex flex-col justify-between gap-6 bg-gradient-to-br from-emerald-50 via-card to-card p-6 sm:p-8 lg:flex-row lg:items-center">
          <div className="flex min-w-0 items-start gap-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800"><UserRound size={28} aria-hidden="true" /></span>
            <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-widest text-emerald-800">Student ID</p><h2 className="mt-2 break-words text-2xl font-semibold text-[var(--brand-ink)]">{profile.studentId}</h2><p className="mt-2 break-words text-sm text-muted-foreground">{profile.professionalProfile.headline || 'Student profile'}</p></div>
          </div>
          <div className="shrink-0 lg:max-w-sm"><ConnectionControl key={studentId} studentId={studentId} onUpdated={load} /></div>
        </div>
        <dl className="grid grid-cols-2 divide-x divide-border border-t border-border py-5 text-center">
          <div><dt className="inline-flex items-center gap-2 text-xs text-muted-foreground"><Network size={14} aria-hidden="true" />Connections</dt><dd className="mt-1 text-2xl font-semibold text-[var(--brand-ink)]">{profile.statistics.connectionsCount}</dd></div>
          <div><dt className="inline-flex items-center gap-2 text-xs text-muted-foreground"><ThumbsUp size={14} aria-hidden="true" />Endorsements</dt><dd className="mt-1 text-2xl font-semibold text-[var(--brand-ink)]">{profile.statistics.endorsementsReceived}</dd></div>
        </dl>
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <section className="ui-card"><h2 className="text-lg font-semibold">About</h2><p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-muted-foreground">{profile.professionalProfile.bio || 'No bio added.'}</p></section>
          <section className="ui-card">
            <h2 className="text-lg font-semibold">Skills & endorsements</h2><p className="mb-5 mt-2 text-sm leading-6 text-muted-foreground">Endorse skills you have seen this student use. Endorsements are peer recommendations, not qualifications.</p>
            <SkillEndorsements key={studentId} studentId={studentId} skills={profile.skills} onEndorsed={() => setProfile(current => current ? { ...current, statistics: { ...current.statistics, endorsementsReceived: current.statistics.endorsementsReceived + 1 } } : current)} />
            {!!profile.verifiedSkills?.length && <div className="mt-6 border-t border-border pt-5"><h3 className="text-sm font-semibold">Published employer verifications</h3><ul className="mt-3 space-y-2">{profile.verifiedSkills.map(skill => <li key={skill._id} className="rounded-xl bg-background p-3 text-sm"><strong className="break-words">{skill.skillName}</strong><p className="mt-1 text-xs text-muted-foreground">{skill.company?.name ?? 'Company unavailable'}</p></li>)}</ul></div>}
          </section>
          {profile.experience.length > 0 && <section className="ui-card"><h2 className="flex items-center gap-2 text-lg font-semibold"><BriefcaseBusiness size={19} className="text-emerald-700" aria-hidden="true" />Experience</h2><ul className="mt-5 space-y-5">{profile.experience.map((experience, index) => <li key={index} className="border-l-2 border-emerald-200 pl-4">
            <h3 className="break-words text-sm font-semibold">{experience.title}</h3><p className="mt-1 break-words text-sm text-muted-foreground">{experience.company}</p>
            <p className="mt-2 text-xs text-muted-foreground">{experience.duration || [experience.startDate ? new Date(experience.startDate).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : '', experience.endDate ? new Date(experience.endDate).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : experience.startDate ? 'Present' : ''].filter(Boolean).join(' - ')}</p>
          </li>)}</ul></section>}
          {profile.education.length > 0 && <section className="ui-card"><h2 className="flex items-center gap-2 text-lg font-semibold"><GraduationCap size={19} className="text-emerald-700" aria-hidden="true" />Education</h2><ul className="mt-5 space-y-5">{profile.education.map((education, index) => <li key={index} className="border-l-2 border-emerald-200 pl-4"><h3 className="break-words text-sm font-semibold">{[education.degree, education.fieldOfStudy].filter(Boolean).join(' · ') || education.programme || education.institution}</h3><p className="mt-1 break-words text-sm text-muted-foreground">{education.institution}</p>{education.graduationDate && <p className="mt-2 text-xs text-muted-foreground">Graduation: {new Date(education.graduationDate).getFullYear()}</p>}</li>)}</ul></section>}
        </div>
        <aside className="min-w-0 space-y-6" aria-label="Shared academic information">
          <section className="ui-card">
            <h2 className="text-lg font-semibold">Shared academic information</h2>
            {typeof profile.academicInfo?.cumulativeAverage === 'number' ? <div className="mt-4 rounded-2xl bg-background p-4"><p className="text-xs text-muted-foreground">Profile C.A</p><p className="mt-1 text-2xl font-semibold text-emerald-800">{profile.academicInfo.cumulativeAverage.toFixed(2)}</p>{profile.academicInfo.academicStanding && <p className="mt-2 text-sm capitalize text-muted-foreground">{profile.academicInfo.academicStanding.replace(/_/g, ' ').toLowerCase()}</p>}</div> : <p className="mt-3 text-sm text-muted-foreground">Profile academic standing is not shared.</p>}
            {profile.importedAcademic && <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4"><h3 className="text-xs font-semibold text-emerald-900">Administrator-imported C.A</h3><p className="mt-1 text-2xl font-semibold text-emerald-900">{profile.importedAcademic.cumulativeAverage.toFixed(2)}</p><p className="mt-2 text-xs text-muted-foreground">Recorded {new Date(profile.importedAcademic.verificationDate).toLocaleDateString()}. Not an official transcript.</p></div>}
          </section>
          <section className="ui-card space-y-3"><h2 className="text-sm font-semibold">Your network</h2><p className="text-sm leading-6 text-muted-foreground">Review connection requests and manage accepted connections.</p><Link className="ui-btn ui-btn-secondary" href="/students?view=connections">My connections</Link></section>
        </aside>
      </div>
    </>}
  </div>;
}
