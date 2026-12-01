/**
 * GET /api/leaderboards - Get student leaderboards
 * Query params:
 *   - type: cumulative_average, connections, endorsements (default: cumulative_average)
 *   - programme: filter by programme
 *   - limit: top N results (default 50, max 500)
 * Phase 1: Student Rankings & Leaderboards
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
    const type = searchParams.get('type') || 'cumulative_average';
    const programme = searchParams.get('programme') || '';
    const limit = Math.min(500, Math.max(1, parseInt(searchParams.get('limit') || '50')));

    const filter: Record<string, any> = {
      'professionalProfile.visibility': 'public',
      'academicInfo.cumulativeAverage': { $gt: 0 },
    };

    if (programme) {
      filter['education.programme'] = programme;
    }

    let sortField = '-academicInfo.cumulativeAverage';
    let title = 'Top Students by Cumulative Average';

    switch (type) {
      case 'connections':
        sortField = '-statistics.connectionsCount';
        title = 'Most Connected Students';
        break;
      case 'endorsements':
        sortField = '-statistics.endorsementsReceived';
        title = 'Most Endorsed Students';
        break;
      case 'cumulative_average':
      default:
        sortField = '-academicInfo.cumulativeAverage';
        title = 'Top Students by Academic Standing';
    }

    const leaderboard = await StudentProfessionalProfile.find(filter)
      .select({
        studentId: 1,
        'professionalProfile.headline': 1,
        'academicInfo.cumulativeAverage': 1,
        'academicInfo.academicStanding': 1,
        'statistics.connectionsCount': 1,
        'statistics.endorsementsReceived': 1,
        'education.programme': 1,
      })
      .sort(sortField)
      .limit(limit)
      .lean();

    // Add rank
    const ranked = leaderboard.map((student, index) => ({
      ...student,
      rank: index + 1,
    }));

    // Find current user's rank
    let sortFieldKey: keyof typeof leaderboard[0] = 'academicInfo' as any;
    let topValue = 0;

    if (leaderboard.length > 0) {
      const firstStudent = leaderboard[0] as Record<string, any>;
      topValue = firstStudent[sortField.substring(1)] || 0;
    }

    const currentUserRank = await StudentProfessionalProfile.countDocuments({
      ...filter,
      [sortField.substring(1)]: {
        $gt: topValue,
      },
    });

    return NextResponse.json({
      title,
      type,
      leaderboard: ranked,
      currentUserRank: currentUserRank + 1,
      limit,
    });
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    return NextResponse.json(
      { error: 'Failed to fetch leaderboard' },
      { status: 500 }
    );
  }
}
