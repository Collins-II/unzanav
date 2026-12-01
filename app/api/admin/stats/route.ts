import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import Report from "@/lib/database/models/Report";
import SystemMetrics from "@/lib/database/models/SystemMetrics";
import { checkAdminAccess } from "@/lib/admin";

export async function GET(request: NextRequest) {
  try {
    const admin = await checkAdminAccess();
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

    // Revenue mock data (adjust based on your actual revenue model)
    const revenue = {
      thisMonth: 12500,
      lastMonth: 11200,
      growth: ((12500 - 11200) / 11200 * 100).toFixed(2),
    };

    // Uptime
    const uptime = latestMetrics?.uptime || 99.9;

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
        revenue: {
          thisMonth: revenue.thisMonth,
          lastMonth: revenue.lastMonth,
          growth: parseFloat(revenue.growth),
        },
        system: {
          cpuUsage: latestMetrics?.cpuUsage || 0,
          memoryUsage: latestMetrics?.memoryUsage || 0,
          diskUsage: latestMetrics?.diskUsage || 0,
          errorRate: latestMetrics?.errorRate || 0,
          responseTime: latestMetrics?.apiResponseTime || 0,
          healthScore: latestMetrics?.healthScore || 100,
          uptime: uptime,
          backupStatus: latestMetrics?.backupStatus || "pending",
        },
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
