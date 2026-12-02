'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import ConnectionControl from '@/components/network/ConnectionControl';
import SkillEndorsements from '@/components/network/SkillEndorsements';

interface StudentProfile {
  studentId: string;
  academicInfo?: {
    cumulativeAverage?: number;
    academicStanding?: string;
  };
  importedAcademic?: { cumulativeAverage: number; verificationDate: string } | null;
  professionalProfile: {
    headline: string;
    bio: string;
    viewCount: number;
  };
  skills: Array<{ name: string; endorsements?: number }>;
  verifiedSkills: Array<{ _id: string; skillName: string; company: { name: string } | null }>;
  experience: Array<{ title: string; company: string; startDate: Date; endDate?: Date }>;
  education: Array<{ programme: string; institution: string; startDate: Date }>;
  statistics: {
    connectionsCount: number;
    endorsementsReceived: number;
  };
}

export default function StudentProfilePage() {
  const params = useParams();
  const studentId = params.id as string;
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch(`/api/students/${studentId}`);
        if (!response.ok) throw new Error('Failed to load profile');
        const data = await response.json();
        setProfile(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error loading profile');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [studentId]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-blue-500"></div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center">
        <div className="text-red-600 text-lg mb-4">{error || 'Profile not found'}</div>
        <Link href="/students" className="text-blue-600 hover:underline">
          Back to Student Directory
        </Link>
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
                <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                  {profile.studentId.charAt(0)}
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">{profile.studentId}</h1>
                  <p className="text-gray-600">{profile.professionalProfile.headline}</p>
                </div>
              </div>

              {/* Academic Standing Badge */}
              {typeof profile.academicInfo?.cumulativeAverage === 'number' && <div className="mt-4 inline-block">
                <span
                  className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    profile.academicInfo.academicStanding === 'EXCELLENT'
                      ? 'bg-green-100 text-green-800'
                      : profile.academicInfo.academicStanding === 'GOOD'
                        ? 'bg-blue-100 text-blue-800'
                        : profile.academicInfo.academicStanding === 'SATISFACTORY'
                          ? 'bg-yellow-100 text-yellow-800'
                          : profile.academicInfo.academicStanding === 'AT_RISK'
                            ? 'bg-orange-100 text-orange-800'
                            : 'bg-red-100 text-red-800'
                  }`}
                >
                  Profile C.A: {profile.academicInfo.cumulativeAverage.toFixed(2)} -{' '}
                  {profile.academicInfo.academicStanding ?? 'N/A'}
                </span>
              </div>}
              {profile.importedAcademic && <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
                Administrator-imported C.A: <strong>{profile.importedAcademic.cumulativeAverage.toFixed(2)}</strong>
                <p className="mt-1 text-xs text-emerald-800">Recorded {new Date(profile.importedAcademic.verificationDate).toLocaleDateString()} after an administrator checked a source.</p>
              </div>}
            </div>

            <ConnectionControl studentId={studentId} />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid grid-cols-3 gap-6">
          {/* Sidebar Stats */}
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
                <div>
                  <div className="text-2xl font-bold text-green-600">{profile.professionalProfile.viewCount}</div>
                  <div className="text-xs text-gray-600">Profile Views</div>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="col-span-2 space-y-6">
            {/* Bio */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">About</h2>
              <p className="text-gray-700">{profile.professionalProfile.bio || 'No bio added yet'}</p>
            </div>

            {/* Skills */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Skills</h2>
              <SkillEndorsements studentId={studentId} skills={profile.skills} />
              {profile.verifiedSkills.length > 0 && <div className="mt-5">
                <h3 className="font-semibold">Employer-attested skills</h3>
                <p className="text-sm text-gray-600">These claims were made by an employer and approved for publication by the student.</p>
                <ul className="mt-2 space-y-2">{profile.verifiedSkills.map(skill => <li key={skill._id} className="rounded-lg bg-blue-50 p-3 text-sm">
                  <strong>{skill.skillName}</strong> · {skill.company?.name ?? 'Company unavailable'}
                </li>)}</ul>
              </div>}
            </div>

            {/* Experience */}
            {profile.experience.length > 0 && (
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Experience</h2>
                <div className="space-y-4">
                  {profile.experience.map((exp, idx) => (
                    <div key={idx} className="border-l-2 border-blue-500 pl-4">
                      <div className="font-semibold text-gray-900">{exp.title}</div>
                      <div className="text-sm text-gray-600">{exp.company}</div>
                      <div className="text-xs text-gray-500">
                        {new Date(exp.startDate).getFullYear()} -{' '}
                        {exp.endDate ? new Date(exp.endDate).getFullYear() : 'Present'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Education */}
            {profile.education.length > 0 && (
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Education</h2>
                <div className="space-y-4">
                  {profile.education.map((edu, idx) => (
                    <div key={idx} className="border-l-2 border-green-500 pl-4">
                      <div className="font-semibold text-gray-900">{edu.programme}</div>
                      <div className="text-sm text-gray-600">{edu.institution}</div>
                      <div className="text-xs text-gray-500">Started {new Date(edu.startDate).getFullYear()}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
