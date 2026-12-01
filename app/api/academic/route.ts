/**
 * GET /api/academic - Get current user's academic records and transcript
 * POST /api/academic - Add academic record (admin/sync only)
 * Phase 1: Academic Records & C.A Management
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
    const { AcademicRecord } = await import('@/lib/phase1-models');

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get('studentId') || (session.user.studentId as string);
    const isOwnRecord = studentId === session.user.studentId;

    // Only allow users to view their own records or if admin
    if (!isOwnRecord && session.user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    const records = await AcademicRecord.find({ studentId })
      .sort({ semester: -1 })
      .lean();

    if (!records.length) {
      return NextResponse.json({
        studentId,
        records: [],
        summary: {
          totalSemesters: 0,
          overallCumulativeAverage: 0,
          currentStanding: 'NO_DATA',
          academicWarnings: 0,
        },
      });
    }

    // Calculate summary
    const totalGradePoints = records.reduce((sum, r) => sum + (r.cumulativeAverage || 0), 0);
    const overallCumulativeAverage = totalGradePoints / records.length;
    
    const warnings = records.filter(r => r.academicStanding === 'AT_RISK' || r.academicStanding === 'PROBATION');

    let currentStanding = 'SATISFACTORY';
    if (overallCumulativeAverage >= 3.7) currentStanding = 'EXCELLENT';
    else if (overallCumulativeAverage >= 3.3) currentStanding = 'GOOD';
    else if (overallCumulativeAverage < 2.0) currentStanding = 'PROBATION';
    else if (overallCumulativeAverage < 2.8) currentStanding = 'AT_RISK';

    return NextResponse.json({
      studentId,
      records,
      summary: {
        totalSemesters: records.length,
        overallCumulativeAverage: parseFloat(overallCumulativeAverage.toFixed(2)),
        currentStanding,
        academicWarnings: warnings.length,
      },
    });
  } catch (error) {
    console.error('Error fetching academic records:', error);
    return NextResponse.json(
      { error: 'Failed to fetch academic records' },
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

    // Only admins and designated services can create records
    if (session.user.role !== 'admin' && !session.user.isService) {
      return NextResponse.json(
        { error: 'Only administrators can create academic records' },
        { status: 403 }
      );
    }

    // Lazy load models only when actually used
    const { AcademicRecord, StudentProfessionalProfile } = await import('@/lib/phase1-models');

    const body = await request.json();
    const {
      studentId,
      semester,
      cumulativeAverage,
      academicStanding,
      courses,
      achievements,
      warnings,
    } = body;

    if (!studentId || !semester || cumulativeAverage === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields: studentId, semester, cumulativeAverage' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Check if record already exists for this semester
    const existing = await AcademicRecord.findOne({ studentId, semester });
    
    if (existing) {
      return NextResponse.json(
        { error: 'Academic record for this semester already exists' },
        { status: 409 }
      );
    }

    // Create record
    const record = new AcademicRecord({
      studentId,
      semester,
      cumulativeAverage,
      academicStanding: academicStanding || 'SATISFACTORY',
      courses: courses || [],
      achievements: achievements || [],
      warnings: warnings || [],
    });

    await record.save();

    // Update student profile with latest academic info
    await StudentProfessionalProfile.updateOne(
      { studentId },
      {
        'academicInfo.cumulativeAverage': cumulativeAverage,
        'academicInfo.academicStanding': academicStanding || 'SATISFACTORY',
        'academicInfo.lastUpdate': new Date(),
      },
      { upsert: true }
    );

    return NextResponse.json(record, { status: 201 });
  } catch (error) {
    console.error('Error creating academic record:', error);
    return NextResponse.json(
      { error: 'Failed to create academic record' },
      { status: 500 }
    );
  }
}
