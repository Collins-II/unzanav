/**
 * GET /api/students/:id - Get specific student's public profile
 * Phase 1: Student Discovery & Profile Viewing
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { connectToDatabase } from '@/lib/database';
import { authOptions } from '@/lib/authOptions';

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
    const { StudentProfessionalProfile } = await import('@/lib/phase1-models');

    await connectToDatabase();

    const { id: studentId } = await params;
    const currentUserId = session.user.studentId as string;

    const profile = await StudentProfessionalProfile.findOne({ studentId }).lean();

    if (!profile) {
      return NextResponse.json(
        { error: 'Student profile not found' },
        { status: 404 }
      );
    }

    // Check visibility settings
    const visibility = profile.professionalProfile?.visibility || 'public';
    const isOwnProfile = currentUserId === studentId;

    if (visibility === 'private' && !isOwnProfile) {
      return NextResponse.json(
        { error: 'This profile is private' },
        { status: 403 }
      );
    }

    // Track profile view
    if (!isOwnProfile) {
      await StudentProfessionalProfile.updateOne(
        { studentId },
        { $inc: { 'professionalProfile.viewCount': 1 } }
      );
    }

    // For non-owner, exclude sensitive data based on visibility
    let sanitizedProfile = { ...profile };
    if (!isOwnProfile && visibility === 'friends') {
      // Check if users are connected (would need Connection model check here)
      // For now, treat as public if not friends-only implemented
    }

    return NextResponse.json(sanitizedProfile);
  } catch (error) {
    console.error('Error fetching student profile:', error);
    return NextResponse.json(
      { error: 'Failed to fetch student profile' },
      { status: 500 }
    );
  }
}
