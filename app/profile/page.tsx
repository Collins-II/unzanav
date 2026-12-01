'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Edit2, X } from 'lucide-react';
import { AnimatedCard, AnimatedButton, FadeIn } from '@/components/ui/AnimatedCard';
import { ProfileSkeleton } from '@/components/ui/LoadingSkeletons';
import { useToast } from '@/components/notifications/Toast';
import { Badge, Loader } from '@/components/ui/UtilityComponents';

interface StudentProfile {
  studentId: string;
  academicInfo: {
    cumulativeAverage: number;
    academicStanding: string;
  };
  professionalProfile: {
    headline: string;
    bio: string;
    visibility: 'public' | 'friends' | 'private';
  };
  skills: string[];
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
      setIsEditing(false);
      toast.success('Profile saved', 'Your profile has been updated successfully');
    } catch (err) {
      toast.error('Error saving profile', err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setSaving(false);
    }
  };

  const addSkill = () => {
    if (newSkill.trim()) {
      setFormData({
        ...formData,
        skills: [...(formData.skills || []), newSkill.trim()],
      });
      setNewSkill('');
      toast.success('Skill added', 'The skill has been added to your profile');
    }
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
                <Badge variant={
                  profile.academicInfo.academicStanding === 'EXCELLENT'
                    ? 'success'
                    : profile.academicInfo.academicStanding === 'GOOD'
                      ? 'primary'
                      : 'warning'
                }>
                  C.A: {profile.academicInfo.cumulativeAverage.toFixed(2)} -{' '}
                  {profile.academicInfo.academicStanding}
                </Badge>
              </FadeIn>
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
                          {skill}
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
                        {skill}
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
                  disabled={saving}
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
