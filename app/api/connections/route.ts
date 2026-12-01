/**
 * GET /api/connections - Get current user's connections/network
 * POST /api/connections - Create new connection
 * Phase 1: Student Networking & Connections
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
    const { Connection } = await import('@/lib/phase1-models');

    await connectToDatabase();

    const studentId = session.user.studentId as string;
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || 'accepted'; // accepted, pending, blocked
    const page = Math.max(0, parseInt(searchParams.get('page') || '0'));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20')));
    const skip = page * limit;

    // Get connections where user is from or to
    const filter: Record<string, any> = {
      $or: [
        { from: studentId },
        { to: studentId },
      ],
      status,
    };

    const [connections, total] = await Promise.all([
      Connection.find(filter)
        .populate('from', 'studentId professionalProfile.headline skills')
        .populate('to', 'studentId professionalProfile.headline skills')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 })
        .lean(),
      Connection.countDocuments(filter),
    ]);

    return NextResponse.json({
      connections,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching connections:', error);
    return NextResponse.json(
      { error: 'Failed to fetch connections' },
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
    const { Connection } = await import('@/lib/phase1-models');

    await connectToDatabase();

    const body = await request.json();
    const { to, message } = body;
    const from = session.user.studentId as string;

    if (!to) {
      return NextResponse.json(
        { error: 'Target student ID required' },
        { status: 400 }
      );
    }

    if (from === to) {
      return NextResponse.json(
        { error: 'Cannot connect with yourself' },
        { status: 400 }
      );
    }

    // Get StudentProfessionalProfile for updates
    const { StudentProfessionalProfile } = await import('@/lib/phase1-models');

    await connectToDatabase();

    // Check if connection already exists
    const existing = await Connection.findOne({
      $or: [
        { from, to },
        { from: to, to: from },
      ],
    });

    if (existing) {
      return NextResponse.json(
        { error: 'Connection already exists', connection: existing },
        { status: 409 }
      );
    }

    // Create new connection
    const connection = new Connection({
      from,
      to,
      message: message || '',
      status: 'pending', // Auto-accept can be configured based on preferences
      connectionType: 'student',
    });

    await connection.save();

    // Update statistics
    await StudentProfessionalProfile.updateOne(
      { studentId: from },
      { $inc: { 'statistics.connectionsCount': 1 } }
    );

    await StudentProfessionalProfile.updateOne(
      { studentId: to },
      { $inc: { 'statistics.connectionsCount': 1 } }
    );

    return NextResponse.json(connection, { status: 201 });
  } catch (error) {
    console.error('Error creating connection:', error);
    return NextResponse.json(
      { error: 'Failed to create connection' },
      { status: 500 }
    );
  }
}
