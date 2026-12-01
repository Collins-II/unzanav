/**
 * GET /api/endorsements - Get endorsements for current user or a specific skill
 * POST /api/endorsements - Create a skill endorsement
 * Phase 1: Skill Endorsements & Reputation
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
    const { Endorsement } = await import('@/lib/phase1-models');

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const to = searchParams.get('to') || (session.user.studentId as string);
    const skillName = searchParams.get('skill') || '';
    const page = Math.max(0, parseInt(searchParams.get('page') || '0'));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20')));
    const skip = page * limit;

    const filter: Record<string, any> = { to };

    if (skillName) {
      filter.skillName = skillName;
    }

    const [endorsements, total] = await Promise.all([
      Endorsement.find(filter)
        .populate('from', 'studentId professionalProfile.headline')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 })
        .lean(),
      Endorsement.countDocuments(filter),
    ]);

    // Group by skill
    const bySkill: Record<string, any> = {};
    endorsements.forEach((e: any) => {
      if (!bySkill[e.skillName]) {
        bySkill[e.skillName] = [];
      }
      bySkill[e.skillName].push(e);
    });

    return NextResponse.json({
      endorsements: bySkill,
      total,
      pagination: {
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching endorsements:', error);
    return NextResponse.json(
      { error: 'Failed to fetch endorsements' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Lazy load models only when actually used
    const { Endorsement, StudentProfessionalProfile } = await import('@/lib/phase1-models');

    await connectToDatabase();

    const body = await request.json();
    const { to, skillName } = body;
    const from = session.user.studentId as string;

    if (!to || !skillName) {
      return NextResponse.json(
        { error: 'Target student ID and skill name required' },
        { status: 400 }
      );
    }

    if (from === to) {
      return NextResponse.json(
        { error: 'Cannot endorse yourself' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Check if endorsement already exists
    const existing = await Endorsement.findOne({ from, to, skillName });

    if (existing) {
      return NextResponse.json(
        { error: 'You have already endorsed this skill' },
        { status: 409 }
      );
    }

    // Verify the skill exists in the target student's profile
    const targetProfile = await StudentProfessionalProfile.findOne({ studentId: to });
    
    if (!targetProfile || !targetProfile.skills.includes(skillName)) {
      return NextResponse.json(
        { error: 'Skill not found in target student profile' },
        { status: 404 }
      );
    }

    // Create endorsement
    const endorsement = new Endorsement({
      from,
      to,
      skillName,
      endorsementType: 'skill_validation',
    });

    await endorsement.save();

    // Update statistics
    await StudentProfessionalProfile.updateOne(
      { studentId: to },
      { $inc: { 'statistics.endorsementsReceived': 1 } }
    );

    return NextResponse.json(endorsement, { status: 201 });
  } catch (error) {
    console.error('Error creating endorsement:', error);
    return NextResponse.json(
      { error: 'Failed to create endorsement' },
      { status: 500 }
    );
  }
}
