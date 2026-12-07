/**
 * GET /api/students/search - Search and filter students
 * Query params:
 *   - q: search query (student ID, skills, headline, bio)
 *   - skills: comma-separated skills filter
 *   - academicStanding: filter by academic standing
 *   - page: pagination (default 0)
 *   - limit: results per page (default 20, max 100)
 * Phase 1: Student Discovery & Search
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

    const { searchParams } = new URL(request.url);
    const query = (searchParams.get('q') || '').trim();
    const skillsParam = searchParams.get('skills') || '';
    const academicStanding = searchParams.get('academicStanding') || '';
    const requestedPage = Number(searchParams.get('page') ?? '0');
    const requestedLimit = Number(searchParams.get('limit') ?? '20');
    if (!Number.isSafeInteger(requestedPage) || !Number.isSafeInteger(requestedLimit)) {
      return NextResponse.json({ error: 'Page and limit must be whole numbers.' }, { status: 400 });
    }
    const page = Math.max(0, requestedPage);
    const limit = Math.min(100, Math.max(1, requestedLimit));

    const skip = page * limit;

    // Build filter
    const filter: Record<string, unknown> = {
      'professionalProfile.visibility': 'public', // Only show public profiles
    };

    if (query) {
      const pattern = { $regex: query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
      filter.$or = ['studentId', 'professionalProfile.headline', 'professionalProfile.bio', 'skills.name']
        .map(field => ({ [field]: pattern }));
    }

    // Filter by skills
    if (skillsParam) {
      const skills = skillsParam.split(',').map(skill => skill.trim()).filter(Boolean);
      if (skills.length) {
        filter['skills.name'] = { $in: skills.map(skill => new RegExp(`^${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')) };
      }
    }

    // Filter by academic standing
    if (academicStanding) {
      filter['academicInfo.academicStanding'] = academicStanding;
      filter['academicInfo.shareAcademicStanding'] = true;
    }

    // Execute search
    const [profiles, total] = await Promise.all([
      StudentProfessionalProfile.find(filter)
        .select({
          studentId: 1,
          'professionalProfile.headline': 1,
          'professionalProfile.bio': 1,
          'professionalProfile.viewCount': 1,
          'academicInfo.cumulativeAverage': 1,
          'academicInfo.academicStanding': 1,
          'academicInfo.shareAcademicStanding': 1,
          skills: 1,
          'statistics.connectionsCount': 1,
          'statistics.endorsementsReceived': 1,
        })
        .sort({ 'professionalProfile.viewCount': -1, studentId: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      StudentProfessionalProfile.countDocuments(filter),
    ]);

    return NextResponse.json({
      profiles: profiles.map(profile => profile.academicInfo?.shareAcademicStanding === true
        ? profile
        : { ...profile, academicInfo: undefined }),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Error searching students:', error);
    return NextResponse.json(
      { error: 'Failed to search students' },
      { status: 500 }
    );
  }
}
