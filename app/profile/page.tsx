'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Edit2, X } from 'lucide-react';
import { AnimatedCard, AnimatedButton, FadeIn } from '@/components/ui/AnimatedCard';
import { ProfileSkeleton } from '@/components/ui/LoadingSkeletons';
import { useToast } from '@/components/notifications/Toast';
import { Badge, Loader } from '@/components/ui/UtilityComponents';
import StudentSkillAttestations from '@/components/network/StudentSkillAttestations';
import ImportedAcademic from '@/components/network/ImportedAcademic';
import { milestonePoints, milestones, pointsForAwards } from '@/lib/milestones';

interface StudentProfile {
  studentId: string;
  academicInfo?: {
    cumulativeAverage?: number;
    academicStanding?: string;
    shareAcademicStanding?: boolean;
    useAcademicForMatching?: boolean;
  };
  professionalProfile: {
    headline: string;
    bio: string;
    visibility: 'public' | 'friends' | 'private';
  };
  skills: Array<{ name: string; endorsements?: number; endorsedBy?: string[] }>;
  awards?: Array<'profile_complete' | 'first_connection' | 'first_application'>;
  experience: Array<{ title: string; company: string; startDate: string; endDate?: string }>;
  education: Array<{ programme: string; institution: string; startDate: string }>;
  social?: Record<string, string>;
  statistics: {
    connectionsCount: number;
    endorsementsReceived: number;
  };
}


export default function ProfilePage() {
  const router = useRouter();
  const toast = useToast();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingVisibility, setSavingVisibility] = useState(false);
  const [savingMatching, setSavingMatching] = useState(false);
  const [refreshingAchievements, setRefreshingAchievements] = useState(false);
  const [newSkill, setNewSkill] = useState('');

  const [formData, setFormData] = useState<Partial<StudentProfile>>({});

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch('/api/profile');
        if (!response.ok) throw new Error('Failed to load profile');
        const data = await response.json();
        setProfile(data);
        setFormData(data);
      } catch (err) {
        console.error('Error:', err);
        toast.error('Failed to load profile', 'Please try again later');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [toast]);

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          professionalProfile: formData.professionalProfile,
          skills: formData.skills,
          experience: formData.experience,
          education: formData.education,
          social: formData.social,
        }),
      });

      if (!response.ok) throw new Error('Failed to save profile');
      const updated = await response.json();
      setProfile(updated);
      setFormData(updated);
      setIsEditing(false);
      toast.success('Profile saved', 'Your profile has been updated successfully');
    } catch (err) {
      toast.error('Error saving profile', err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setSaving(false);
    }
  };

  const setAcademicVisibility = async (shareAcademicStanding: boolean) => {
    setSavingVisibility(true);
    try {
      const response = await fetch('/api/profile/academic-visibility', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shareAcademicStanding }),
      });
      if (!response.ok) throw new Error('Could not update academic visibility');
      setProfile(current => current ? {
        ...current,
        academicInfo: { ...current.academicInfo, shareAcademicStanding },
      } : current);
      toast.success('Privacy updated', shareAcademicStanding ? 'Your academic standing can now be shared.' : 'Your academic standing is private.');
    } catch (error) {
      toast.error('Privacy update failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setSavingVisibility(false);
    }
  };

  const addSkill = () => {
    if (newSkill.trim()) {
      setFormData({
        ...formData,
        skills: [...(formData.skills || []), { name: newSkill.trim() }],
      });
      setNewSkill('');
      toast.success('Skill added', 'The skill has been added to your profile');
    }
  };

  const setAcademicMatching = async (enabled: boolean) => {
    setSavingMatching(true);
    try {
      const response = await fetch('/api/profile/academic-matching', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enabled }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not update academic matching');
      setProfile(current => current ? { ...current, academicInfo: { ...current.academicInfo, useAcademicForMatching: enabled } } : current);
      toast.success('Matching preference updated', enabled ? 'Verified C.A may be used for your matches.' : 'Your C.A will no longer be used for matches.');
    } catch (error) {
      toast.error('Matching preference failed', error instanceof Error ? error.message : 'Please try again.');
    } finally { setSavingMatching(false); }
  };

  const refreshAchievements = async () => {
    setRefreshingAchievements(true);
    try {
      const response = await fetch('/api/profile/achievements', { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not update achievements');
      setProfile(current => current ? { ...current, awards: data.awards } : current);
      toast.success('Achievements updated', 'Existing eligible milestones have been checked.');
    } catch (error) {
      toast.error('Achievements update failed', error instanceof Error ? error.message : 'Please try again.');
    } finally { setRefreshingAchievements(false); }
  };

  const removeSkill = (index: number) => {
    setFormData({
      ...formData,
      skills: formData.skills?.filter((_, i) => i !== index) || [],
    });
  };

  if (loading) {
    return <ProfileSkeleton />;
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <FadeIn>
          <AnimatedCard animation="slideUp" className="p-12 text-center max-w-md">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Create Your Profile</h2>
            <p className="text-gray-600 mb-6">Get started by setting up your professional profile</p>
            <AnimatedButton
              variant="primary"
              size="lg"
              onClick={() => setIsEditing(true)}
            >
              Create Profile
            </AnimatedButton>
          </AnimatedCard>
        </FadeIn>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow animate-slide-down">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <div className="flex items-center gap-4 mb-4 animate-fade-in">
                <div className="w-20 h-20 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white text-3xl font-bold shadow-lg">
                  {profile.studentId.charAt(0)}
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">{profile.studentId}</h1>
                  <p className="text-gray-600">{profile.professionalProfile.headline || 'No headline yet'}</p>
                </div>
              </div>

              {/* Academic Standing Badge */}
              <FadeIn delay={100}>
                {typeof profile.academicInfo?.cumulativeAverage === 'number' && <Badge variant={
                  profile.academicInfo.academicStanding === 'EXCELLENT'
                    ? 'success'
                    : profile.academicInfo.academicStanding === 'GOOD'
                      ? 'primary'
                      : 'warning'
                }>
                  Profile C.A: {profile.academicInfo.cumulativeAverage.toFixed(2)} -{' '}
                  {profile.academicInfo.academicStanding}
                </Badge>}
                <label className="mt-5 flex items-start gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={profile.academicInfo?.shareAcademicStanding === true}
                    disabled={savingVisibility || saving}
                    onChange={(event) => void setAcademicVisibility(event.target.checked)}
                    className="mt-1"
                  />
                  <span>
                    Share my profile C.A and academic standing with people who can view my profile.
                    Public profiles may also appear on the academic leaderboard.
                  </span>
                </label>
                <label className="mt-3 flex items-start gap-2 text-sm text-gray-700">
                  <input type="checkbox" checked={profile.academicInfo?.useAcademicForMatching === true}
                    disabled={savingMatching} onChange={event => void setAcademicMatching(event.target.checked)} className="mt-1" />
                  <span>Use my verified C.A to personalize my internship matches. This is separate from sharing it on my profile, and I can turn it off at any time.</span>
                </label>
              </FadeIn>
              <ImportedAcademic />
            </div>

            <FadeIn delay={150}>
              <AnimatedButton
                variant={isEditing ? 'secondary' : 'primary'}
                size="md"
                onClick={() => setIsEditing(!isEditing)}
                icon={isEditing ? <X size={20} /> : <Edit2 size={20} />}
              >
                {isEditing ? 'Cancel' : 'Edit Profile'}
              </AnimatedButton>
            </FadeIn>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <AnimatedCard
              animation="slideLeft"
              delay={100}
              className="p-6 mb-6"
            >
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Profile Stats</h3>
              <div className="space-y-4">
                <div className="animate-fade-in">
                  <div className="text-3xl font-bold text-blue-600">{profile.statistics.connectionsCount}</div>
                  <div className="text-xs text-gray-600 mt-1">Connections</div>
                </div>
                <div className="animate-fade-in" style={{ animationDelay: '50ms' }}>
                  <div className="text-3xl font-bold text-purple-600">{profile.statistics.endorsementsReceived}</div>
                  <div className="text-xs text-gray-600 mt-1">Endorsements</div>
                </div>
              </div>
            </AnimatedCard>

            {!isEditing && (
              <AnimatedCard
                animation="slideLeft"
                delay={150}
                className="p-6"
              >
                <h3 className="text-sm font-semibold text-gray-900 mb-4">Visibility</h3>
                <Badge variant={
                  profile.professionalProfile.visibility === 'public'
                    ? 'primary'
                    : profile.professionalProfile.visibility === 'friends'
                      ? 'info'
                      : 'warning'
                }>
                  {profile.professionalProfile.visibility === 'public'
                    ? '🔓 Public'
                    : profile.professionalProfile.visibility === 'friends'
                      ? '👥 Friends Only'
                      : '🔒 Private'}
                </Badge>
              </AnimatedCard>
            )}
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Bio */}
            <AnimatedCard
              animation="slideUp"
              delay={100}
              className="p-6"
            >
              <h2 className="text-lg font-semibold text-gray-900 mb-4">About</h2>
              {isEditing ? (
                <textarea
                  value={formData.professionalProfile?.bio || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      professionalProfile: {
                        ...formData.professionalProfile!,
                        bio: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  rows={4}
                  placeholder="Tell us about yourself..."
                />
              ) : (
                <p className="text-gray-700 leading-relaxed">
                  {profile.professionalProfile.bio || 'No bio added yet. Edit to add one!'}
                </p>
              )}
            </AnimatedCard>

            <AnimatedCard className="p-6">
              <h2 className="text-lg font-semibold text-gray-900">Achievements</h2>
              <p className="mt-1 text-sm text-gray-600">{pointsForAwards(profile.awards)} points · {milestonePoints} points per milestone</p>
              <button type="button" disabled={refreshingAchievements} onClick={() => void refreshAchievements()} className="mt-2 text-sm text-blue-700 underline disabled:opacity-50">
                {refreshingAchievements ? 'Checking milestones…' : 'Check existing milestones'}
              </button>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {milestones.map(milestone => {
                  const earned = (profile.awards ?? []).includes(milestone.code);
                  return <div key={milestone.code} className={`rounded-lg border p-3 ${earned ? 'border-blue-200 bg-blue-50' : 'border-gray-200 bg-gray-50'}`}>
                    <p className="font-semibold">{milestone.label} {earned ? '✓' : ''}</p>
                    <p className="mt-1 text-xs text-gray-600">{milestone.description}</p>
                    <p className="mt-2 text-xs font-medium">{earned ? 'Earned' : 'Not earned yet'}</p>
                  </div>;
                })}
              </div>
            </AnimatedCard>

            <StudentSkillAttestations />

            {/* Skills */}
            <AnimatedCard
              animation="slideUp"
              delay={150}
              className="p-6"
            >
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Skills</h2>
              {isEditing ? (
                <div>
                  <div className="flex gap-2 mb-4">
                    <input
                      type="text"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && addSkill()}
                      placeholder="Add a skill..."
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    />
                    <AnimatedButton
                      onClick={addSkill}
                      variant="primary"
                    >
                      Add
                    </AnimatedButton>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {formData.skills?.map((skill, idx) => (
                      <Badge key={idx} variant="primary" size="md">
                        <span className="flex items-center gap-1">
                          {skill.name}
                          <button
                            onClick={() => removeSkill(idx)}
                            className="font-bold hover:text-blue-600 ml-1"
                          >
                            ×
                          </button>
                        </span>
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {profile.skills.length > 0 ? (
                    profile.skills.map((skill, idx) => (
                      <Badge key={idx} variant="primary" size="md">
                        {skill.name}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-gray-500 text-sm">No skills added yet</p>
                  )}
                </div>
              )}
            </AnimatedCard>

            {/* Save Button */}
            {isEditing && (
              <FadeIn delay={200}>
                <AnimatedButton
                  onClick={handleSaveProfile}
                  disabled={saving || savingVisibility}
                  loading={saving}
                  variant="primary"
                  size="lg"
                  icon={<Save size={20} />}
                  className="w-full"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </AnimatedButton>
              </FadeIn>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
