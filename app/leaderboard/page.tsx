'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { ArrowUpRight, Award, GraduationCap, Network, ShieldCheck, ThumbsUp, Trophy } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { StudentNetworkNav } from '@/components/network/StudentNetworkNav';

interface LeaderboardStudent {
  rank: number;
  studentId: string;
  professionalProfile?: { headline?: string };
  academicInfo?: { cumulativeAverage?: number; academicStanding?: string };
  statistics?: { connectionsCount?: number; endorsementsReceived?: number };
  points?: number;
}

type LeaderboardType = 'cumulative_average' | 'connections' | 'endorsements' | 'points';
const categories = {
  cumulative_average: { label: 'Academic standing', metric: 'C.A', icon: GraduationCap, description: 'Public profiles that share a profile C.A and academic standing. Administrator-imported C.A is not included.' },
  connections: { label: 'Connections', metric: 'Connections', icon: Network, description: 'Accepted professional connections on public student profiles.' },
  endorsements: { label: 'Endorsements', metric: 'Endorsements', icon: ThumbsUp, description: 'Skill endorsements received by public student profiles.' },
  points: { label: 'Milestones', metric: 'Points', icon: Award, description: 'Public profiles with earned milestones. Each of the three milestones is worth 20 points and can be earned once.' },
};

function metricValue(student: LeaderboardStudent, type: LeaderboardType) {
  switch (type) {
    case 'cumulative_average': return student.academicInfo?.cumulativeAverage?.toFixed(2) ?? '-';
    case 'connections': return student.statistics?.connectionsCount ?? 0;
    case 'endorsements': return student.statistics?.endorsementsReceived ?? 0;
    case 'points': return student.points ?? 0;
  }
}

function LeaderboardContent() {
  const { data: session } = useSession();
  const params = useSearchParams();
  const selected = params.get('type');
  const type: LeaderboardType = selected === 'points' || selected === 'connections' || selected === 'endorsements' ? selected : 'cumulative_average';
  const [students, setStudents] = useState<LeaderboardStudent[]>([]);
  const [userRank, setUserRank] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const category = categories[type];

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(`/api/leaderboards?type=${type}&limit=50`, { signal: controller.signal, cache: 'no-store' });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not load rankings.');
        if (!controller.signal.aborted) { setStudents(data.leaderboard); setUserRank(data.currentUserRank); }
      } catch (error) {
        if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'Could not load rankings.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [type, revision]);

  return (
    <div className="portal-content space-y-6">
      <PageHeader eyebrow="Student community" title="Leaderboards" subtitle="Student rankings for academic standing, connections, endorsements and milestones." />
      <StudentNetworkNav active="leaderboard" />

      <section className="ui-card space-y-5" aria-labelledby="leaderboard-category-title">
        <h2 id="leaderboard-category-title" className="text-sm font-semibold">Ranking category</h2>
        <nav className="flex flex-wrap gap-2" aria-label="Leaderboard category">
          {(['cumulative_average', 'connections', 'endorsements', 'points'] as const).map(key => {
            const Icon = categories[key].icon;
            return <Link key={key} href={`/leaderboard?type=${key}`} scroll={false} aria-current={type === key ? 'page' : undefined} className={`ui-btn ${type === key ? 'ui-btn-primary' : 'ui-btn-secondary'}`}><Icon size={16} aria-hidden="true" />{categories[key].label}</Link>;
          })}
        </nav>
        <p className="text-sm leading-6 text-muted-foreground">{category.description}</p>
      </section>

      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="flex items-center gap-5 rounded-[var(--surface-radius)] border border-emerald-200 bg-emerald-50 p-6" aria-labelledby="my-rank-title">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-700 text-white"><Trophy size={24} aria-hidden="true" /></span>
          <div className="min-w-0">
            <h2 id="my-rank-title" className="text-sm font-medium text-emerald-900">Your rank · {category.label}</h2>
            <p role="status" className="mt-1 text-2xl font-semibold text-emerald-950">{loading ? 'Loading...' : error ? 'Unavailable' : userRank === null ? 'Not ranked' : `#${userRank}`}</p>
          </div>
        </section>
        <section className="ui-card flex items-start gap-3">
          <ShieldCheck size={21} className="mt-0.5 shrink-0 text-emerald-700" aria-hidden="true" />
          <div><h2 className="text-sm font-semibold">Your visibility settings apply</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Only public profiles appear. Academic rankings also require academic sharing to be enabled.</p><Link className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-emerald-800 hover:underline" href="/profile">Manage profile privacy <ArrowUpRight size={14} aria-hidden="true" /></Link></div>
        </section>
      </div>

      <section className="space-y-4" aria-labelledby="rankings-title" aria-busy={loading}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 id="rankings-title" className="text-lg font-semibold text-[var(--brand-ink)]">Rankings</h2><p className="text-xs text-muted-foreground">Up to 50 public profiles · Equal scores share a rank</p></div>
        {loading ? <div role="status" className="ui-card text-sm text-muted-foreground">Loading rankings...</div> : error ? <div className="ui-card space-y-4"><p role="alert" className="text-sm text-red-700">{error}</p><button type="button" className="ui-btn ui-btn-secondary" onClick={() => setRevision(value => value + 1)}>Try again</button></div> :
          students.length ? <div className="overflow-hidden rounded-[var(--surface-radius)] border border-border bg-card">
            <table className="w-full table-fixed text-sm">
              <caption className="sr-only">{category.label} leaderboard</caption>
              <thead className="border-b border-border bg-background text-xs text-muted-foreground">
                <tr><th scope="col" className="w-14 px-3 py-4 text-left sm:w-20 sm:px-6">Rank</th><th scope="col" className="px-3 py-4 text-left">Student</th><th scope="col" className="w-24 break-words px-3 py-4 text-right sm:w-36 sm:px-6">{category.metric}</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {students.map(student => <tr key={student.studentId} className={student.studentId === session?.user?.studentId ? 'bg-emerald-50' : 'hover:bg-background'}>
                  <td className="px-3 py-5 align-top font-semibold text-emerald-800 sm:px-6">#{student.rank}</td>
                  <td className="px-3 py-5">
                    <Link className="break-words font-semibold text-[var(--brand-ink)] hover:text-emerald-800 hover:underline" href={`/students/${encodeURIComponent(student.studentId)}`}>{student.studentId}<ArrowUpRight size={13} className="ml-1 inline" aria-hidden="true" /></Link>
                    {student.studentId === session?.user?.studentId && <span className="ml-2 text-xs font-medium text-emerald-800">You</span>}
                    {student.professionalProfile?.headline && <p className="mt-1 break-words text-xs leading-5 text-muted-foreground">{student.professionalProfile.headline}</p>}
                    {type === 'cumulative_average' && student.academicInfo?.academicStanding && <p className="mt-1 text-xs capitalize text-muted-foreground">{student.academicInfo.academicStanding.replace(/_/g, ' ').toLowerCase()}</p>}
                  </td>
                  <td className="px-3 py-5 text-right align-top text-lg font-semibold tabular-nums text-emerald-800 sm:px-6">{metricValue(student, type)}</td>
                </tr>)}
              </tbody>
            </table>
          </div> : <div className="ui-card space-y-3 text-center">
            <Trophy size={28} className="mx-auto text-emerald-700" aria-hidden="true" /><h3 className="font-semibold">No rankings in this category</h3><p className="text-sm text-muted-foreground">No eligible public profiles are available.</p><Link href="/students" className="ui-btn ui-btn-secondary">Browse students</Link>
          </div>}
      </section>
    </div>
  );
}

export default function LeaderboardPage() {
  return <Suspense fallback={<div className="portal-content"><p role="status">Loading leaderboards...</p></div>}><LeaderboardContent /></Suspense>;
}
