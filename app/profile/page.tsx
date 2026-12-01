'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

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
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newSkill, setNewSkill] = useState('');

  // Form state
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
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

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
      alert('Profile saved successfully!');
    } catch (err) {
      alert('Error saving profile: ' + (err instanceof Error ? err.message : 'Unknown error'));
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
    }
  };

  const removeSkill = (index: number) => {
    setFormData({
      ...formData,
      skills: formData.skills?.filter((_, i) => i !== index) || [],
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-blue-500"></div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Create Your Profile</h2>
          <p className="text-gray-600 mb-6">Get started by setting up your professional profile</p>
          <button
            onClick={() => setIsEditing(true)}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Create Profile
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-20 h-20 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white text-3xl font-bold">
                  {profile.studentId.charAt(0)}
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">{profile.studentId}</h1>
                  <p className="text-gray-600">{profile.professionalProfile.headline || 'No headline yet'}</p>
                </div>
              </div>

              {/* Academic Standing Badge */}
              <div className="mt-4 inline-block">
                <span
                  className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    profile.academicInfo.academicStanding === 'EXCELLENT'
                      ? 'bg-green-100 text-green-800'
                      : profile.academicInfo.academicStanding === 'GOOD'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-yellow-100 text-yellow-800'
                  }`}
                >
                  C.A: {profile.academicInfo.cumulativeAverage.toFixed(2)} -{' '}
                  {profile.academicInfo.academicStanding}
                </span>
              </div>
            </div>

            <button
              onClick={() => setIsEditing(!isEditing)}
              className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
                isEditing
                  ? 'bg-gray-600 text-white hover:bg-gray-700'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {isEditing ? 'Cancel' : 'Edit Profile'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid grid-cols-3 gap-6">
          {/* Sidebar */}
          <div className="col-span-1">
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Profile Stats</h3>
              <div className="space-y-3">
                <div>
                  <div className="text-2xl font-bold text-blue-600">{profile.statistics.connectionsCount}</div>
                  <div className="text-xs text-gray-600">Connections</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-purple-600">{profile.statistics.endorsementsReceived}</div>
                  <div className="text-xs text-gray-600">Endorsements</div>
                </div>
              </div>
            </div>

            {!isEditing && (
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-sm font-semibold text-gray-900 mb-4">Visibility</h3>
                <span className="inline-block px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
                  {profile.professionalProfile.visibility === 'public'
                    ? '🔓 Public'
                    : profile.professionalProfile.visibility === 'friends'
                      ? '👥 Friends Only'
                      : '🔒 Private'}
                </span>
              </div>
            )}
          </div>

          {/* Main Content */}
          <div className="col-span-2 space-y-6">
            {/* Bio */}
            <div className="bg-white rounded-lg shadow p-6">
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={4}
                  placeholder="Tell us about yourself..."
                />
              ) : (
                <p className="text-gray-700">{profile.professionalProfile.bio || 'No bio added yet. Edit to add one!'}</p>
              )}
            </div>

            {/* Skills */}
            <div className="bg-white rounded-lg shadow p-6">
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
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <button
                      onClick={addSkill}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {formData.skills?.map((skill, idx) => (
                      <span key={idx} className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full flex items-center gap-2">
                        {skill}
                        <button
                          onClick={() => removeSkill(idx)}
                          className="font-bold hover:text-blue-600"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {profile.skills.length > 0 ? (
                    profile.skills.map((skill, idx) => (
                      <span key={idx} className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
                        {skill}
                      </span>
                    ))
                  ) : (
                    <p className="text-gray-500 text-sm">No skills added yet</p>
                  )}
                </div>
              )}
            </div>

            {/* Save Button */}
            {isEditing && (
              <button
                onClick={handleSaveProfile}
                disabled={saving}
                className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
