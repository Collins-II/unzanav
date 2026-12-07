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
import { milestonePoints, milestones, pointsForAwards } from '@/lib/milestones';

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
    const requestedLimit = Number(searchParams.get('limit') ?? '50');
    if (!['cumulative_average', 'connections', 'endorsements', 'points'].includes(type) || !Number.isSafeInteger(requestedLimit)) {
      return NextResponse.json({ error: 'Invalid leaderboard category or limit.' }, { status: 400 });
    }
    const limit = Math.min(500, Math.max(1, requestedLimit));

    const filter: Record<string, any> = {
      'professionalProfile.visibility': 'public',
    };

    if (programme) {
      filter['education.programme'] = programme;
    }

    if (type === 'points') {
      const current = session.user.studentId
        ? await StudentProfessionalProfile.findOne({ ...filter, studentId: session.user.studentId }).select('awards').lean()
        : null;
      const currentPoints = current ? pointsForAwards(current.awards) : 0;
      const [result] = await StudentProfessionalProfile.aggregate<{
        leaderboard: Array<{ studentId: string; professionalProfile?: { headline?: string }; points: number }>;
        above: Array<{ count: number }>;
      }>([
        { $match: filter },
        { $project: {
          studentId: 1, 'professionalProfile.headline': 1,
          points: { $multiply: [milestonePoints, { $size: { $setIntersection: [
            { $cond: [{ $isArray: '$awards' }, '$awards', []] },
            milestones.map(milestone => milestone.code),
          ] } }] },
        } },
        { $match: { points: { $gt: 0 } } },
        { $facet: {
          leaderboard: [{ $sort: { points: -1, studentId: 1 } }, { $limit: limit }],
          above: [{ $match: { points: { $gt: currentPoints } } }, { $count: 'count' }],
        } },
      ]);
      let previousPoints = -1;
      let rank = 0;
      const ranked = result.leaderboard.map((student, index) => {
        if (student.points !== previousPoints) rank = index + 1;
        previousPoints = student.points;
        return { ...student, rank };
      });
      return NextResponse.json({
        title: 'Milestone Points', type, leaderboard: ranked,
        currentUserRank: currentPoints > 0 ? 1 + (result.above[0]?.count ?? 0) : null,
        limit,
      }, { headers: { 'Cache-Control': 'private, no-store' } });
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
        filter['academicInfo.shareAcademicStanding'] = true;
        filter['academicInfo.cumulativeAverage'] = { $gt: 0 };
    }

    const leaderboard = await StudentProfessionalProfile.find(filter)
      .select({
        studentId: 1,
        'professionalProfile.headline': 1,
        ...(sortField === '-academicInfo.cumulativeAverage' ? {
          'academicInfo.cumulativeAverage': 1,
          'academicInfo.academicStanding': 1,
        } : {}),
        'statistics.connectionsCount': 1,
        'statistics.endorsementsReceived': 1,
        'education.programme': 1,
      })
      .sort({ [sortField.substring(1)]: -1, studentId: 1 })
      .limit(limit)
      .lean();

    const valueFor = (student: typeof leaderboard[number]) => sortField === '-academicInfo.cumulativeAverage'
      ? student.academicInfo?.cumulativeAverage ?? 0
      : sortField === '-statistics.connectionsCount'
        ? student.statistics?.connectionsCount ?? 0
        : student.statistics?.endorsementsReceived ?? 0;
    let previousValue: number | undefined;
    let rank = 0;
    const ranked = leaderboard.map((student, index) => {
      const value = valueFor(student);
      if (value !== previousValue) rank = index + 1;
      previousValue = value;
      return { ...student, rank };
    });

    const currentProfile = session.user.studentId
      ? await StudentProfessionalProfile.findOne({ ...filter, studentId: session.user.studentId }).lean()
      : null;
    const currentValue = currentProfile ? valueFor(currentProfile) : undefined;
    const currentUserRank = typeof currentValue === 'number'
      ? 1 + await StudentProfessionalProfile.countDocuments({
          ...filter,
          [sortField.substring(1)]: { $gt: currentValue },
        })
      : null;

    return NextResponse.json({
      title,
      type,
      leaderboard: ranked,
      currentUserRank,
      limit,
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    return NextResponse.json(
      { error: 'Failed to fetch leaderboard' },
      { status: 500 }
    );
  }
}
