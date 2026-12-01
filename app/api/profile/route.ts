/**
 * GET /api/profile - Get current user's profile
 * PUT /api/profile - Update current user's profile
 * Phase 1: Student Professional Profiles
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { connectToDatabase } from '@/lib/database';
import { authOptions } from '@/lib/authOptions';

export async function GET(request: NextRequest) {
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

    const studentId = session.user.studentId as string;
    
    const profile = await StudentProfessionalProfile.findOne({ studentId }).lean();

    if (!profile) {
      // Return empty profile template for new users
      return NextResponse.json({
        studentId,
        academicInfo: {
          cumulativeAverage: 0,
          academicStanding: 'SATISFACTORY',
        },
        professionalProfile: {
          headline: '',
          bio: '',
          visibility: 'public',
          viewCount: 0,
          joinedDate: new Date(),
        },
        skills: [],
        experience: [],
        education: [],
        recommendations: [],
        certifications: [],
        portfolio: [],
        social: {},
        statistics: {
          connectionsCount: 0,
          recommendationsCount: 0,
          endorsementsReceived: 0,
          applicationsSubmitted: 0,
          internshipsCompleted: 0,
        },
      });
    }

    return NextResponse.json(profile);
  } catch (error) {
    console.error('Error fetching profile:', error);
    return NextResponse.json(
      { error: 'Failed to fetch profile' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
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

    const body = await request.json();
    const studentId = session.user.studentId as string;

    await connectToDatabase();

    // Validate input
    const allowedFields = [
      'professionalProfile',
      'skills',
      'experience',
      'education',
      'certifications',
      'portfolio',
      'social',
    ];

    const updateData: Record<string, any> = {};
    
    for (const field of allowedFields) {
      if (field in body) {
        updateData[field] = body[field];
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: 'No valid fields to update' },
        { status: 400 }
      );
    }

    // Update last profile update timestamp
    updateData['statistics.lastProfileUpdate'] = new Date();

    const profile = await StudentProfessionalProfile.findOneAndUpdate(
      { studentId },
      updateData,
      { new: true, upsert: true }
    ).lean();

    return NextResponse.json(profile);
  } catch (error) {
    console.error('Error updating profile:', error);
    return NextResponse.json(
      { error: 'Failed to update profile' },
      { status: 500 }
    );
  }
}
