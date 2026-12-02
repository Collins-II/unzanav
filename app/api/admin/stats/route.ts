import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import Report from "@/lib/database/models/Report";
import SystemMetrics from "@/lib/database/models/SystemMetrics";
import { checkAdminAccess } from "@/lib/admin";

export async function GET(request: NextRequest) {
  try {
    await checkAdminAccess();
    await connectToDatabase();

    // Get all metrics
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ status: "active" });
    const adminCount = await User.countDocuments({ role: "admin" });
    const staffCount = await User.countDocuments({ role: "staff" });
    const studentCount = await User.countDocuments({ role: "student" });

    // Report stats
    const totalReports = await Report.countDocuments();
    const pendingReports = await Report.countDocuments({ status: "pending" });
    const resolvedReports = await Report.countDocuments({ status: "resolved" });
    const highPriorityReports = await Report.countDocuments({
      priority: "high",
      status: "pending",
    });

    // User activity (this month)
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const newUsersThisMonth = await User.countDocuments({
      createdAt: { $gte: monthStart },
    });

    // System metrics
    const latestMetrics = await SystemMetrics.findOne().sort({ createdAt: -1 });

    // Calculate active rate
    const activeRate =
      totalUsers > 0
        ? ((activeUsers / totalUsers) * 100).toFixed(2)
        : "0.00";

    return NextResponse.json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          active: activeUsers,
          activeRate: parseFloat(activeRate),
          admins: adminCount,
          staff: staffCount,
          students: studentCount,
          newThisMonth: newUsersThisMonth,
        },
        reports: {
          total: totalReports,
          pending: pendingReports,
          resolved: resolvedReports,
          highPriority: highPriorityReports,
          resolutionRate:
            totalReports > 0
              ? ((resolvedReports / totalReports) * 100).toFixed(2)
              : "0.00",
        },
        revenue: null,
        system: {
          cpuUsage: latestMetrics?.cpuUsage ?? null,
          memoryUsage: latestMetrics?.memoryUsage ?? null,
          diskUsage: latestMetrics?.diskUsage ?? null,
          errorRate: latestMetrics?.errorRate ?? null,
          responseTime: latestMetrics?.apiResponseTime ?? null,
          healthScore: latestMetrics?.healthScore ?? null,
          uptime: latestMetrics?.uptime ?? null,
          backupStatus: latestMetrics?.backupStatus ?? null,
        },
      },
    });
  } catch (error) {
    console.error("GET /api/admin/stats:", error);
    return NextResponse.json(
      { success: false, error: "Could not load admin statistics" },
      { status: 500 }
    );
  }
}
