/**
 * POST /api/academic/sync - Bulk sync academic records from admin portal
 * Admin-only endpoint for scheduled/manual academic data synchronization
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { connectToDatabase } from '@/lib/database';
import { authOptions } from '@/lib/authOptions';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Only admins and service accounts can sync
    if (session.user.role !== 'admin' && !session.user.isService) {
      return NextResponse.json(
        { error: 'Only administrators can sync academic records' },
        { status: 403 }
      );
    }

    // Lazy load models only when actually used
    const { AcademicRecord, StudentProfessionalProfile } = await import('@/lib/phase1-models');

    const body = await request.json();
    const { records, dryRun = false } = body;

    if (!Array.isArray(records) || records.length === 0) {
      return NextResponse.json(
        { error: 'Records array required and must not be empty' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const results = {
      total: records.length,
      created: 0,
      updated: 0,
      skipped: 0,
      errors: [] as Array<{ record: number; error: string }>,
    };

    for (let i = 0; i < records.length; i++) {
      try {
        const {
          studentId,
          semester,
          cumulativeAverage,
          academicStanding,
          courses,
          achievements,
          warnings,
        } = records[i];

        // Validation
        if (!studentId || !semester || cumulativeAverage === undefined) {
          results.errors.push({
            record: i,
            error: 'Missing required fields: studentId, semester, cumulativeAverage',
          });
          results.skipped++;
          continue;
        }

        if (dryRun) {
          results.created++;
          continue;
        }

        // Check if record exists
        const existing = await AcademicRecord.findOne({ studentId, semester });

        if (existing) {
          // Update existing record
          await AcademicRecord.updateOne(
            { studentId, semester },
            {
              cumulativeAverage,
              academicStanding: academicStanding || 'SATISFACTORY',
              courses: courses || [],
              achievements: achievements || [],
              warnings: warnings || [],
            }
          );
          results.updated++;
        } else {
          // Create new record
          await AcademicRecord.create({
            studentId,
            semester,
            cumulativeAverage,
            academicStanding: academicStanding || 'SATISFACTORY',
            courses: courses || [],
            achievements: achievements || [],
            warnings: warnings || [],
          });
          results.created++;
        }

        // Update student profile with latest C.A
        await StudentProfessionalProfile.updateOne(
          { studentId },
          {
            'academicInfo.cumulativeAverage': cumulativeAverage,
            'academicInfo.academicStanding': academicStanding || 'SATISFACTORY',
            'academicInfo.lastUpdate': new Date(),
          },
          { upsert: true }
        );
      } catch (error) {
        results.errors.push({
          record: i,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
        results.skipped++;
      }
    }

    return NextResponse.json({
      message: dryRun ? 'Dry run completed' : 'Sync completed successfully',
      results,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('Error during academic sync:', error);
    return NextResponse.json(
      { error: 'Failed to sync academic records' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    if (session.user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Only administrators can view sync status' },
        { status: 403 }
      );
    }

    // Lazy load models only when actually used
    const { AcademicRecord, StudentProfessionalProfile } = await import('@/lib/phase1-models');

    await connectToDatabase();

    // Get stats
    const totalRecords = await AcademicRecord.countDocuments();
    const totalStudents = await StudentProfessionalProfile.countDocuments();
    const studentsWithRecords = await StudentProfessionalProfile.countDocuments({
      'academicInfo.cumulativeAverage': { $gt: 0 },
    });

    return NextResponse.json({
      status: 'healthy',
      statistics: {
        totalAcademicRecords: totalRecords,
        totalStudents,
        studentsWithAcademicRecords: studentsWithRecords,
        percentageWithRecords: ((studentsWithRecords / totalStudents) * 100).toFixed(2),
      },
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('Error getting sync status:', error);
    return NextResponse.json(
      { error: 'Failed to get sync status' },
      { status: 500 }
    );
  }
}
