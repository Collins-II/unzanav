/**
 * GET /api/students/:id - Get specific student's public profile
 * Phase 1: Student Discovery & Profile Viewing
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { connectToDatabase } from '@/lib/database';
import { authOptions } from '@/lib/authOptions';
import { getImportedAcademic } from '@/lib/imported-academic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Lazy load models only when actually used
    const { StudentProfessionalProfile, Connection } = await import('@/lib/phase1-models');

    await connectToDatabase();

    const { id: studentId } = await params;
    const currentUserId = session.user.studentId;

    const profile = await StudentProfessionalProfile.findOne({ studentId }).lean();

    if (!profile) {
      return NextResponse.json(
        { error: 'Student profile not found' },
        { status: 404 }
      );
    }

    // Check visibility settings
    const visibility = profile.professionalProfile?.visibility;
    const isOwnProfile = currentUserId === studentId;

    if (!isOwnProfile && visibility !== 'public') {
      const connected = visibility === 'friends' && currentUserId
        ? await Connection.exists({
            status: 'connected',
            $or: [
              { from: currentUserId, to: studentId },
              { from: studentId, to: currentUserId },
            ],
          })
        : false;

      if (!connected) {
        return NextResponse.json(
          { error: 'This profile is private' },
          { status: 403 }
        );
      }
    }

    // Track profile view
    if (!isOwnProfile) {
      await StudentProfessionalProfile.updateOne(
        { studentId },
        { $inc: { 'professionalProfile.viewCount': 1 } }
      );
    }

    await import('@/lib/phase2-models');
    const { default: SkillAttestation } = await import('@/lib/database/models/SkillAttestation');
    const verifiedSkills = await SkillAttestation.find({ studentId, status: 'approved' })
      .select('skillName company').populate('company', 'name').sort({ createdAt: -1 }).limit(100).lean();
    const academicInfo = profile.academicInfo;
    let visibleAcademicInfo: Omit<NonNullable<typeof academicInfo>, 'useAcademicForMatching'> | typeof academicInfo;
    if (academicInfo && (isOwnProfile || academicInfo.shareAcademicStanding === true)) {
      if (isOwnProfile) visibleAcademicInfo = academicInfo;
      else {
        const { useAcademicForMatching, ...shared } = academicInfo;
        void useAcademicForMatching;
        visibleAcademicInfo = shared;
      }
    }
    const importedAcademic = isOwnProfile || academicInfo?.shareImportedAcademic === true
      ? await getImportedAcademic(studentId)
      : null;
    const visibleProfile = { ...profile, academicInfo: visibleAcademicInfo };
    return NextResponse.json({ ...visibleProfile, importedAcademic, verifiedSkills }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Error fetching student profile:', error);
    return NextResponse.json(
      { error: 'Failed to fetch student profile' },
      { status: 500 }
    );
  }
}
