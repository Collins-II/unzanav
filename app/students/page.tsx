'use client';

import { Suspense, useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, ArrowUpRight, Network, Search, ThumbsUp, Users } from 'lucide-react';
import { StudentGridSkeleton } from '@/components/ui/LoadingSkeletons';
import { PageHeader } from '@/components/ui/PageHeader';
import { StudentNetworkNav } from '@/components/network/StudentNetworkNav';
import { ConnectionActions, type StudentConnection } from '@/components/network/ConnectionControl';

interface StudentProfile {
  studentId: string;
  professionalProfile: { headline?: string; bio?: string };
  academicInfo?: { cumulativeAverage?: number; academicStanding?: string };
  skills: { name: string }[];
  statistics: { connectionsCount: number; endorsementsReceived: number };
}

function StudentDirectory() {
  const [query, setQuery] = useState('');
  const [skills, setSkills] = useState('');
  const [standing, setStanding] = useState('');
  const [search, setSearch] = useState({ query: '', skills: '', standing: '', page: 0 });
  const [result, setResult] = useState<{ profiles: StudentProfile[]; total: number; pages: number }>({ profiles: [], total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams({ q: search.query, skills: search.skills, academicStanding: search.standing, page: String(search.page), limit: '12' });
        const response = await fetch(`/api/students/search?${params}`, { signal: controller.signal, cache: 'no-store' });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not load students.');
        if (!controller.signal.aborted) setResult({ profiles: data.profiles, total: data.pagination.total, pages: data.pagination.pages });
      } catch (error) {
        if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'Could not load students.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [search]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch({ query: query.trim(), skills: skills.trim(), standing, page: 0 });
  }

  function clear() {
    setQuery(''); setSkills(''); setStanding('');
    setSearch({ query: '', skills: '', standing: '', page: 0 });
  }

  return <>
    <form className="ui-card space-y-4" onSubmit={submit} role="search" aria-label="Find students">
      <div>
        <label htmlFor="student-query" className="text-sm font-semibold">Search students</label>
        <div className="relative mt-2">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-3.5 text-muted-foreground" aria-hidden="true" />
          <input id="student-query" className="ui-input ui-input-icon" value={query} onChange={event => setQuery(event.target.value)} placeholder="Student ID, headline or skill" />
        </div>
      </div>
      <div className="grid items-end gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
        <div>
          <label htmlFor="student-skills" className="text-xs font-medium text-muted-foreground">Skills</label>
          <input id="student-skills" className="ui-input mt-2" value={skills} onChange={event => setSkills(event.target.value)} placeholder="e.g. Python, research" />
        </div>
        <div>
          <label htmlFor="student-standing" className="text-xs font-medium text-muted-foreground">Shared academic standing</label>
          <select id="student-standing" className="ui-input mt-2" value={standing} onChange={event => setStanding(event.target.value)}>
            <option value="">All students</option>
            <option value="EXCELLENT">Excellent</option><option value="GOOD">Good</option><option value="SATISFACTORY">Satisfactory</option><option value="AT_RISK">At risk</option><option value="PROBATION">Probation</option>
          </select>
        </div>
        <button type="submit" className="ui-btn ui-btn-primary"><Search size={16} aria-hidden="true" /> Search</button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <p>Only public profiles appear here. Separate skills with commas to match any listed skill.</p>
        <button type="button" className="font-semibold text-emerald-800 underline" onClick={clear}>Clear filters</button>
      </div>
    </form>

    <section aria-label="Student search results" aria-busy={loading} className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-[var(--brand-ink)]">Student directory</h2>
        <p role="status" className="text-sm text-muted-foreground">{loading ? 'Loading students...' : error ? 'Search unavailable' : `${result.total} ${result.total === 1 ? 'profile' : 'profiles'}`}</p>
      </div>
      {loading ? <StudentGridSkeleton count={6} /> : error ? <div className="ui-card space-y-4">
        <p role="alert" className="text-sm text-red-700">{error}</p>
        <button type="button" className="ui-btn ui-btn-secondary" onClick={() => setSearch({ ...search })}>Try again</button>
      </div> : result.profiles.length ? <>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {result.profiles.map(student => <article key={student.studentId} className="ui-card flex min-w-0 flex-col gap-5">
            <div className="flex items-start gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800"><Users size={22} aria-hidden="true" /></span>
              <div className="min-w-0">
                <h3 className="break-words font-semibold text-[var(--brand-ink)]"><Link className="hover:underline" href={`/students/${encodeURIComponent(student.studentId)}`}>{student.studentId}</Link></h3>
                <p className="mt-1 break-words text-sm text-muted-foreground">{student.professionalProfile.headline || 'Student profile'}</p>
              </div>
            </div>
            {student.professionalProfile.bio && <p className="line-clamp-2 break-words text-sm leading-6 text-muted-foreground">{student.professionalProfile.bio}</p>}
            <div className="flex flex-wrap gap-2">
              {student.skills.slice(0, 3).map(skill => <span key={skill.name} className="max-w-full break-words rounded-xl bg-emerald-50 px-3 py-1.5 text-xs text-emerald-900">{skill.name}</span>)}
              {student.skills.length > 3 && <span className="self-center text-xs text-muted-foreground">+{student.skills.length - 3} more</span>}
              {!student.skills.length && <span className="text-xs text-muted-foreground">No skills listed</span>}
            </div>
            {typeof student.academicInfo?.cumulativeAverage === 'number' && <p className="text-xs text-muted-foreground">Shared C.A: <strong>{student.academicInfo.cumulativeAverage.toFixed(2)}</strong>{student.academicInfo.academicStanding ? ` · ${student.academicInfo.academicStanding.replace(/_/g, ' ').toLowerCase()}` : ''}</p>}
            <div className="mt-auto flex flex-wrap gap-4 border-t border-border pt-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><Network size={14} aria-hidden="true" />{student.statistics.connectionsCount} connections</span>
              <span className="inline-flex items-center gap-1.5"><ThumbsUp size={14} aria-hidden="true" />{student.statistics.endorsementsReceived} endorsements</span>
            </div>
            <Link href={`/students/${encodeURIComponent(student.studentId)}`} className="ui-btn ui-btn-secondary">View profile <ArrowUpRight size={16} aria-hidden="true" /></Link>
          </article>)}
        </div>
        {result.pages > 1 && <nav aria-label="Directory pages" className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" className="ui-btn ui-btn-secondary" disabled={search.page === 0} onClick={() => setSearch({ ...search, page: search.page - 1 })}><ArrowLeft size={16} aria-hidden="true" /> Previous</button>
          <span className="text-sm text-muted-foreground">Page {search.page + 1} of {result.pages}</span>
          <button type="button" className="ui-btn ui-btn-secondary" disabled={search.page + 1 >= result.pages} onClick={() => setSearch({ ...search, page: search.page + 1 })}>Next <ArrowRight size={16} aria-hidden="true" /></button>
        </nav>}
      </> : <div className="ui-card space-y-3 py-10 text-center">
        <Users size={28} className="mx-auto text-emerald-700" aria-hidden="true" />
        <h3 className="font-semibold">No students found</h3>
        <p className="text-sm text-muted-foreground">Try a different student ID, skill or academic filter.</p>
        <button type="button" className="ui-btn ui-btn-secondary" onClick={clear}>Clear filters</button>
      </div>}
    </section>
  </>;
}

function StudentConnections() {
  const [connections, setConnections] = useState<StudentConnection[]>([]);
  const [viewer, setViewer] = useState('');
  const [filter, setFilter] = useState<'connected' | 'incoming' | 'outgoing'>('connected');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async (signal?: AbortSignal) => {
    const response = await fetch('/api/connections', { cache: 'no-store', signal });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not load connections.');
    if (!signal?.aborted) { setConnections(data.connections); setViewer(data.studentId); setError(''); }
  }, []);

  const retry = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try { await load(signal); }
    catch (error) { if (!signal?.aborted) setError(error instanceof Error ? error.message : 'Could not load connections.'); }
    finally { if (!signal?.aborted) setLoading(false); }
  }, [load]);

  useEffect(() => {
    const controller = new AbortController();
    void retry(controller.signal);
    return () => controller.abort();
  }, [retry]);

  const groups = {
    connected: connections.filter(item => item.status === 'connected'),
    incoming: connections.filter(item => item.status === 'pending' && item.to === viewer),
    outgoing: connections.filter(item => item.status === 'pending' && item.from === viewer),
  };
  const labels = { connected: 'Connected', incoming: 'Received requests', outgoing: 'Sent requests' };

  return <section className="ui-card space-y-6" aria-busy={loading} aria-labelledby="student-connections-title">
    <div><h2 id="student-connections-title" className="text-lg font-semibold text-[var(--brand-ink)]">My connections</h2><p className="mt-2 text-sm text-muted-foreground">Manage your professional connections and pending requests.</p></div>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Connection status">
      {(['connected', 'incoming', 'outgoing'] as const).map(key => <button key={key} type="button" aria-pressed={filter === key} className={`ui-btn ${filter === key ? 'ui-btn-primary' : 'ui-btn-secondary'}`} onClick={() => setFilter(key)}>{labels[key]} <span>{loading ? '...' : groups[key].length}</span></button>)}
    </div>
    {loading ? <p role="status" className="text-sm text-muted-foreground">Loading connections...</p> : error ? <div className="space-y-3"><p role="alert" className="text-sm text-red-700">{error}</p><button type="button" className="ui-btn ui-btn-secondary" onClick={() => void retry()}>Try again</button></div> :
      groups[filter].length ? <ul className="divide-y divide-border">{groups[filter].map(connection => {
        const other = connection.from === viewer ? connection.to : connection.from;
        return <li key={connection._id} className="flex flex-col justify-between gap-4 py-5 first:pt-0 sm:flex-row sm:items-center">
          <div className="min-w-0"><Link className="break-words font-semibold text-emerald-800 hover:underline" href={`/students/${encodeURIComponent(other)}`}>{other} <ArrowUpRight size={14} className="inline" aria-hidden="true" /></Link><p className="mt-1 text-xs text-muted-foreground">{filter === 'incoming' ? 'Wants to connect with you' : filter === 'outgoing' ? 'Awaiting a response' : 'Professional connection'}</p></div>
          <ConnectionActions studentId={other} viewer={viewer} connection={connection} onChanged={load} />
        </li>;
      })}</ul> : <div className="rounded-2xl border border-dashed border-border p-8 text-center">
        <Network size={28} className="mx-auto text-emerald-700" aria-hidden="true" />
        <h3 className="mt-3 font-semibold">{filter === 'connected' ? 'No connections yet' : filter === 'incoming' ? 'No received requests' : 'No sent requests'}</h3>
        <p className="mt-2 text-sm text-muted-foreground">{filter === 'connected' ? 'Open a student profile to send a connection request.' : 'Pending requests will appear here.'}</p>
        <Link href="/students" className="ui-btn ui-btn-secondary mt-4">Browse students</Link>
      </div>}
    {connections.length === 100 && <p className="text-xs text-muted-foreground">Showing your 100 most recently updated connections and requests.</p>}
  </section>;
}

function StudentsContent() {
  const params = useSearchParams();
  const isConnections = params.get('view') === 'connections';
  return <div className="portal-content space-y-6">
    <PageHeader eyebrow="Student community" title={isConnections ? 'My connections' : 'Students'} subtitle={isConnections ? 'Review requests and manage your student network.' : 'Find public student profiles by ID, skills and interests.'} />
    <StudentNetworkNav active={isConnections ? 'connections' : 'discover'} />
    {isConnections ? <StudentConnections /> : <StudentDirectory />}
  </div>;
}

export default function StudentsPage() {
  return <Suspense fallback={<div className="portal-content"><p role="status">Loading student community...</p></div>}><StudentsContent /></Suspense>;
}
