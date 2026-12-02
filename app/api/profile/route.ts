/**
 * GET /api/profile - Get current user's profile
 * PUT /api/profile - Update current user's profile
 * Phase 1: Student Professional Profiles
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { connectToDatabase } from '@/lib/database';
import { authOptions } from '@/lib/authOptions';
import mongoose from 'mongoose';
import { z } from 'zod';

const skillsSchema = z.array(z.object({ name: z.string().trim().min(1).max(100) })).max(100)
  .refine(skills => new Set(skills.map(skill => skill.name)).size === skills.length, 'Skill names must be unique');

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
          shareAcademicStanding: false,
          useAcademicForMatching: false,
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
    const { StudentProfessionalProfile, Endorsement } = await import('@/lib/phase1-models');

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

    const skills = 'skills' in body ? skillsSchema.safeParse(body.skills) : null;
    if (skills && !skills.success) {
      return NextResponse.json({ error: 'Invalid or duplicate skills' }, { status: 400 });
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: 'No valid fields to update' },
        { status: 400 }
      );
    }

    // Update last profile update timestamp
    updateData['statistics.lastProfileUpdate'] = new Date();

    const profile = await mongoose.connection.transaction(async dbSession => {
      if (skills?.success) {
          const endorsements = await Endorsement.find({ to: studentId }).select('from skillName').session(dbSession).lean();
          const current = await StudentProfessionalProfile.findOne({ studentId }).select('skills').session(dbSession).lean();
          const cleanSkills = skills.data.map(skill => {
            const endorsedBy = endorsements.filter(endorsement => endorsement.skillName === skill.name).map(endorsement => endorsement.from);
            const addedDate = current?.skills.find(existing => existing.name === skill.name)?.addedDate;
            return { name: skill.name, endorsements: endorsedBy.length, endorsedBy, addedDate };
          });
          updateData.skills = cleanSkills;
          updateData['statistics.endorsementsReceived'] = cleanSkills.reduce((sum, skill) => sum + skill.endorsements, 0);
      }
      const saved = await StudentProfessionalProfile.findOneAndUpdate(
        { studentId }, updateData, { new: true, upsert: true, session: dbSession, runValidators: true }
      ).lean();
      if (saved?.professionalProfile?.headline?.trim() && saved.professionalProfile.bio?.trim() && saved.skills?.some(skill => skill.name?.trim())) {
        return StudentProfessionalProfile.findOneAndUpdate(
          { studentId }, { $addToSet: { awards: 'profile_complete' } }, { new: true, session: dbSession }
        ).lean();
      }
      return saved;
    });

    return NextResponse.json(profile);
  } catch (error) {
    console.error('Error updating profile:', error);
    return NextResponse.json(
      { error: 'Failed to update profile' },
      { status: 500 }
    );
  }
}
