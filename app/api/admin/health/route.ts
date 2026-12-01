import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import { checkAdminAccess } from "@/lib/admin";

export async function GET(request: NextRequest) {
  try {
    const admin = await checkAdminAccess();
    await connectToDatabase();

    const startTime = Date.now();

    // Check database connection
    const dbCheck = await User.countDocuments({}).lean();

    const latency = Date.now() - startTime;

    return NextResponse.json({
      success: true,
      status: "healthy",
      checks: {
        database: {
          status: "connected",
          latency: `${latency}ms`,
          recordCount: dbCheck,
        },
        api: {
          status: "operational",
        },
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        status: "unhealthy",
        error: error.message,
      },
      { status: 503 }
    );
  }
}
