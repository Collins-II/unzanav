'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { AlertCircle, ArrowUpRight, Award, Check, Edit2, Globe2, Loader2, LockKeyhole, Plus, RefreshCw, Save, ShieldCheck, Sparkles, Users, X } from 'lucide-react';
import { ProfileSkeleton } from '@/components/ui/LoadingSkeletons';
import { useToast } from '@/components/notifications/Toast';
import ImportedAcademic from '@/components/network/ImportedAcademic';
import { milestonePoints, milestones, pointsForAwards } from '@/lib/milestones';
import { PageHeader } from '@/components/ui/PageHeader';
import { StudentNetworkNav } from '@/components/network/StudentNetworkNav';

type Visibility = 'public' | 'friends' | 'private';
type Skill = { name: string; endorsements?: number };

interface StudentProfile {
  studentId: string;
  academicInfo?: { shareAcademicStanding?: boolean };
  professionalProfile: {
    headline?: string;
    bio?: string;
    visibility: Visibility;
  };
  skills: Skill[];
  awards?: Array<'profile_complete' | 'first_connection' | 'first_application'>;
  statistics: { connectionsCount: number; endorsementsReceived: number };
}

type ProfileDraft = { headline: string; bio: string; visibility: Visibility; skills: Skill[] };

const visibilityOptions = {
  public: { label: 'Public', description: 'Visible to people who can access the student directory.', icon: Globe2 },
  friends: { label: 'Connections only', description: 'Visible to your accepted professional connections.', icon: Users },
  private: { label: 'Private', description: 'Only you can view your professional profile.', icon: LockKeyhole },
};

function draftFrom(profile: StudentProfile): ProfileDraft {
  return {
    headline: profile.professionalProfile.headline ?? '',
    bio: profile.professionalProfile.bio ?? '',
    visibility: profile.professionalProfile.visibility,
    skills: profile.skills.map(skill => ({ ...skill })),
  };
}

export default function ProfilePage() {
  const { data: session } = useSession();
  const toast = useToast();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [draft, setDraft] = useState<ProfileDraft | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [savingVisibility, setSavingVisibility] = useState(false);
  const [refreshingAchievements, setRefreshingAchievements] = useState(false);
  const [newSkill, setNewSkill] = useState('');
  const [skillError, setSkillError] = useState('');
  const headlineInput = useRef<HTMLInputElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);

  const loadProfile = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setLoadError('');
    try {
      const response = await fetch('/api/profile', { cache: 'no-store', signal });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not load your profile.');
      if (!signal?.aborted) {
        setProfile(data);
        setDraft(draftFrom(data));
      }
    } catch (error) {
      if (!signal?.aborted) setLoadError(error instanceof Error ? error.message : 'Could not load your profile.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadProfile(controller.signal);
    return () => controller.abort();
  }, [loadProfile]);

  useEffect(() => {
    if (isEditing) headlineInput.current?.focus();
    else editButton.current?.focus();
  }, [isEditing]);

  function finishEditing() {
    setIsEditing(false);
    setNewSkill('');
    setSkillError('');
    setSaveError('');
  }

  function cancelEditing() {
    if (profile) setDraft(draftFrom(profile));
    finishEditing();
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || !draft) return;
    if (newSkill.trim()) {
      setSkillError('Add this skill or clear the field before saving.');
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          professionalProfile: {
            ...profile.professionalProfile,
            headline: draft.headline.trim(),
            bio: draft.bio.trim(),
            visibility: draft.visibility,
          },
          skills: draft.skills.map(({ name }) => ({ name })),
        }),
      });
      const updated = await response.json();
      if (!response.ok) throw new Error(updated.error || 'Could not save your profile.');
      setProfile(updated);
      setDraft(draftFrom(updated));
      finishEditing();
      toast.success('Profile saved', 'Your profile has been updated.');
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Could not save your profile.');
    } finally {
      setSaving(false);
    }
  }

  function addSkill() {
    if (!draft) return;
    const name = newSkill.trim();
    if (!name) {
      setSkillError('Enter a skill to add.');
    } else if (draft.skills.some(skill => skill.name.toLowerCase() === name.toLowerCase())) {
      setSkillError('This skill is already on your profile.');
    } else if (draft.skills.length >= 100) {
      setSkillError('You can add up to 100 skills.');
    } else {
      setDraft({ ...draft, skills: [...draft.skills, { name }] });
      setNewSkill('');
      setSkillError('');
    }
  }

  async function setAcademicVisibility(shareAcademicStanding: boolean) {
    setSavingVisibility(true);
    try {
      const response = await fetch('/api/profile/academic-visibility', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shareAcademicStanding }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not update academic privacy.');
      setProfile(current => current ? { ...current, academicInfo: { ...current.academicInfo, shareAcademicStanding: data.shareAcademicStanding } } : current);
      toast.success('Privacy updated', data.shareAcademicStanding ? 'Profile academic sharing is enabled.' : 'Profile academic sharing is disabled.');
    } catch (error) {
      toast.error('Privacy update failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setSavingVisibility(false);
    }
  }

  async function refreshAchievements() {
    setRefreshingAchievements(true);
    try {
      const response = await fetch('/api/profile/achievements', { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not check milestones.');
      setProfile(current => current ? { ...current, awards: data.awards } : current);
      toast.success('Milestones checked', 'Your milestone points are up to date.');
    } catch (error) {
      toast.error('Milestone check failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setRefreshingAchievements(false);
    }
  }

  if (loading) return <div className="portal-content" aria-label="Loading profile"><ProfileSkeleton /></div>;

  if (loadError || !profile || !draft) {
    return (
      <div className="portal-content">
        <PageHeader eyebrow="Your account" title="My profile" subtitle="Manage your profile, skills and privacy settings." />
        <StudentNetworkNav active="profile" />
        <section className="ui-card grid justify-items-center gap-4 py-12 text-center" role="alert">
          <AlertCircle size={28} className="text-red-700" aria-hidden="true" />
          <h2 className="text-lg font-semibold">Your profile could not be loaded</h2>
          <p className="text-sm text-muted-foreground">{loadError || 'Please try loading your profile again.'}</p>
          <button type="button" className="ui-btn ui-btn-primary" onClick={() => void loadProfile()}><RefreshCw size={16} aria-hidden="true" /> Try again</button>
        </section>
      </div>
    );
  }

  const studentName: string = typeof session?.user?.name === 'string' ? session.user.name.trim() : '';
  const name = studentName || 'My profile';
  const initials = studentName.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const visibility = visibilityOptions[profile.professionalProfile.visibility];
  const VisibilityIcon = visibility.icon;
  const essentials = [profile.professionalProfile.headline?.trim(), profile.professionalProfile.bio?.trim(), profile.skills.length > 0].filter(Boolean).length;

  return (
    <div className="portal-content space-y-6">
      <PageHeader eyebrow="Your account" title="My profile" subtitle="Manage your profile, skills and privacy settings." actions={
        <button ref={editButton} type="button" className="ui-btn ui-btn-primary" disabled={isEditing} onClick={() => { setDraft(draftFrom(profile)); setIsEditing(true); }}>
          <Edit2 size={16} aria-hidden="true" /> Edit profile
        </button>
      } />
      <StudentNetworkNav active="profile" />

      <section aria-label="Profile overview" className="overflow-hidden rounded-[var(--surface-radius)] border border-emerald-200 bg-card">
        <div className="h-2 bg-emerald-700" />
        <div className="flex flex-col gap-6 bg-gradient-to-br from-emerald-50 via-card to-card p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl border border-emerald-200 bg-emerald-100 text-2xl font-semibold text-emerald-900" aria-hidden="true">
            {initials || <Users size={30} />}
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-xs font-semibold uppercase tracking-widest text-emerald-700">Student profile</span>
            <h2 className="mt-2 break-words text-2xl font-semibold tracking-tight text-[var(--brand-ink)] sm:text-3xl">{name}</h2>
            <p className="mt-2 break-words text-sm text-muted-foreground">{profile.professionalProfile.headline || 'No headline added.'}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full border border-border bg-card px-3 py-1.5">Student ID: {profile.studentId}</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1.5 text-emerald-900"><VisibilityIcon size={13} aria-hidden="true" />{visibility.label}</span>
            </div>
          </div>
          <Link href="/students" className="ui-btn ui-btn-secondary shrink-0 self-start sm:self-center">Find students <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
        <dl className="grid grid-cols-3 divide-x divide-border border-t border-border bg-card px-2 py-5 sm:px-6">
          {[
            { label: 'Connections', value: profile.statistics.connectionsCount, href: '/students?view=connections' },
            { label: 'Endorsements', value: profile.statistics.endorsementsReceived, href: '#profile-skills-title' },
            { label: 'Milestone points', value: pointsForAwards(profile.awards), href: '/leaderboard?type=points' },
          ].map(stat => <div key={stat.label} className="px-2 text-center">
            <dt className="text-xs text-muted-foreground">{stat.label}</dt>
            <dd className="mt-1 text-2xl font-semibold text-[var(--brand-ink)]"><Link className="hover:underline" href={stat.href} aria-label={`${stat.value} ${stat.label.toLowerCase()}`}>{stat.value}</Link></dd>
          </div>)}
        </dl>
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <form onSubmit={saveProfile} className="ui-card space-y-6" aria-labelledby="profile-details-title" aria-busy={saving}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="profile-details-title" className="text-lg font-semibold text-[var(--brand-ink)]">{isEditing ? 'Edit profile' : 'Profile details'}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{isEditing ? 'Save your changes to update your profile.' : 'Your introduction and listed skills.'}</p>
              </div>
              {isEditing && <span className="ui-badge ui-badge-warning">Editing draft</span>}
            </div>

            {isEditing ? <fieldset disabled={saving} className="space-y-5">
              <div>
                <label htmlFor="profile-headline" className="text-sm font-semibold">Headline</label>
                <input ref={headlineInput} id="profile-headline" className="ui-input mt-2" value={draft.headline} maxLength={100} onChange={event => setDraft({ ...draft, headline: event.target.value })} placeholder="e.g. Computer science student interested in web development" aria-describedby="headline-hint" />
                <p id="headline-hint" className="mt-2 text-xs text-muted-foreground">{draft.headline.length}/100 characters</p>
              </div>
              <div>
                <label htmlFor="profile-bio" className="text-sm font-semibold">About you</label>
                <textarea id="profile-bio" className="ui-input mt-2 resize-y" rows={5} value={draft.bio} maxLength={500} onChange={event => setDraft({ ...draft, bio: event.target.value })} placeholder="Your studies, interests and experience" aria-describedby="bio-hint" />
                <p id="bio-hint" className="mt-2 text-xs text-muted-foreground">{draft.bio.length}/500 characters</p>
              </div>
              <div>
                <label htmlFor="profile-visibility" className="text-sm font-semibold">Who can view your profile?</label>
                <select id="profile-visibility" className="ui-input mt-2" value={draft.visibility} onChange={event => {
                  const value = event.target.value;
                  if (value === 'public' || value === 'friends' || value === 'private') setDraft({ ...draft, visibility: value });
                }} aria-describedby="visibility-hint">
                  {Object.entries(visibilityOptions).map(([value, option]) => <option key={value} value={value}>{option.label}</option>)}
                </select>
                <p id="visibility-hint" className="mt-2 text-xs text-muted-foreground">{visibilityOptions[draft.visibility].description}</p>
              </div>
            </fieldset> : <div>
              <h3 className="text-sm font-semibold">About</h3>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-muted-foreground">{profile.professionalProfile.bio || 'No bio added.'}</p>
            </div>}

            <section aria-labelledby="profile-skills-title" className="border-t border-border pt-6">
              <div className="flex items-center gap-2"><Sparkles size={18} className="text-emerald-700" aria-hidden="true" /><h3 id="profile-skills-title" className="font-semibold">Skills</h3></div>
              <p className="mt-2 text-sm text-muted-foreground">Your skills help personalize InternBridge opportunity suggestions.</p>
              {isEditing && <fieldset disabled={saving} className="mt-4">
                <label htmlFor="profile-new-skill" className="sr-only">New skill</label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input id="profile-new-skill" className="ui-input flex-1" value={newSkill} maxLength={100} onChange={event => { setNewSkill(event.target.value); setSkillError(''); }} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); addSkill(); } }} placeholder="e.g. Python, research, public speaking" aria-invalid={!!skillError} aria-describedby={skillError ? 'profile-skill-error' : undefined} />
                  <button type="button" className="ui-btn ui-btn-secondary shrink-0" onClick={addSkill}><Plus size={16} aria-hidden="true" /> Add skill</button>
                </div>
                {skillError && <p id="profile-skill-error" role="alert" className="mt-2 text-sm text-red-700">{skillError}</p>}
              </fieldset>}
              <div className="mt-4 flex flex-wrap gap-2">
                {(isEditing ? draft.skills : profile.skills).map((skill, index) => <span key={skill.name} className="inline-flex max-w-full items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                  <span className="min-w-0 break-words">{skill.name}{!isEditing && <span className="ml-2 text-xs text-emerald-800">{skill.endorsements ?? 0} {(skill.endorsements ?? 0) === 1 ? 'endorsement' : 'endorsements'}</span>}</span>
                  {isEditing && <button type="button" disabled={saving} aria-label={`Remove ${skill.name}`} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:bg-emerald-100" onClick={() => setDraft({ ...draft, skills: draft.skills.filter((_, position) => position !== index) })}><X size={14} aria-hidden="true" /></button>}
                </span>)}
                {(isEditing ? draft.skills : profile.skills).length === 0 && <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">{isEditing ? 'Add a skill above.' : 'No skills listed. Select Edit profile to add skills.'}</p>}
              </div>
            </section>

            {isEditing && <div className="border-t border-border pt-5">
              {saveError && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{saveError}</p>}
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
                <button type="button" className="ui-btn ui-btn-secondary" disabled={saving} onClick={cancelEditing}>Cancel</button>
                <button type="submit" className="ui-btn ui-btn-primary" disabled={saving || savingVisibility || refreshingAchievements}>
                  {saving ? <Loader2 size={16} className="spin" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}{saving ? 'Saving changes...' : 'Save changes'}
                </button>
              </div>
              <p className="mt-3 text-xs leading-5 text-muted-foreground">Update contact details in your <Link href="/dashboard#account" className="font-semibold text-emerald-800 underline">dashboard</Link>. Programme, campus and year are managed by campus administrators.</p>
            </div>}
          </form>

          <section className="ui-card" aria-labelledby="profile-milestones-title">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 id="profile-milestones-title" className="flex items-center gap-2 text-lg font-semibold text-[var(--brand-ink)]"><Award size={20} className="text-emerald-700" aria-hidden="true" /> Your milestones</h2>
                <p className="mt-2 text-sm text-muted-foreground">Earn {milestonePoints} points for each completed milestone. Each can be earned once.</p>
              </div>
              <button type="button" className="ui-btn ui-btn-secondary" disabled={refreshingAchievements || saving} onClick={() => void refreshAchievements()}>
                <RefreshCw size={15} className={refreshingAchievements ? 'spin' : ''} aria-hidden="true" />{refreshingAchievements ? 'Checking...' : 'Check milestones'}
              </button>
            </div>
            <ul className="mt-6 grid gap-3 sm:grid-cols-3">
              {milestones.map(milestone => {
                const earned = (profile.awards ?? []).includes(milestone.code);
                return <li key={milestone.code} className={`rounded-2xl border p-4 ${earned ? 'border-emerald-200 bg-emerald-50' : 'border-border bg-background'}`}>
                  <span className={`mb-4 inline-flex h-9 w-9 items-center justify-center rounded-full ${earned ? 'bg-emerald-700 text-white' : 'bg-card text-muted-foreground'}`}>{earned ? <Check size={18} aria-hidden="true" /> : <Award size={18} aria-hidden="true" />}</span>
                  <h3 className="text-sm font-semibold">{milestone.label}</h3>
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">{milestone.description}</p>
                  <p className="mt-3 text-xs font-semibold text-emerald-800">{earned ? 'Earned' : 'Not earned yet'}</p>
                </li>;
              })}
            </ul>
          </section>
        </div>

        <aside className="min-w-0 space-y-6" aria-label="Profile privacy and academic information">
          <section className="ui-card" aria-labelledby="profile-privacy-title">
            <h2 id="profile-privacy-title" className="flex items-center gap-2 text-lg font-semibold text-[var(--brand-ink)]"><ShieldCheck size={20} className="text-emerald-700" aria-hidden="true" /> Privacy</h2>
            <div className="mt-5 rounded-2xl bg-background p-4">
              <p className="flex items-center gap-2 text-sm font-semibold"><VisibilityIcon size={16} aria-hidden="true" />{visibility.label}</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{visibility.description} Change this in Edit profile.</p>
            </div>
            <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm">
              <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-emerald-700" checked={profile.academicInfo?.shareAcademicStanding === true} disabled={savingVisibility || saving} onChange={event => void setAcademicVisibility(event.target.checked)} aria-describedby="academic-sharing-hint" />
              <span><span className="font-semibold">{savingVisibility ? 'Updating privacy...' : 'Share profile academic standing'}</span><span id="academic-sharing-hint" className="mt-2 block text-xs leading-5 text-muted-foreground">Share profile C.A and standing with people who can view your profile. Public profiles may appear on the academic leaderboard. Imported C.A has its own consent below.</span></span>
            </label>
          </section>

          <ImportedAcademic />

          <section className="rounded-[var(--surface-radius)] border border-emerald-200 bg-emerald-50 p-6" aria-labelledby="profile-essentials-title">
            <h2 id="profile-essentials-title" className="text-sm font-semibold text-emerald-950">Profile completeness</h2>
            <p className="mt-2 text-sm leading-6 text-emerald-900">{essentials} of 3 profile essentials added: a headline, a short bio and at least one skill.</p>
            <Link href="/internships" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:underline">Explore opportunities <ArrowUpRight size={16} aria-hidden="true" /></Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
