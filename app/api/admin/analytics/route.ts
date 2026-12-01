import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import Report from "@/lib/database/models/Report";
import { checkAdminAccess } from "@/lib/admin";

export async function GET(request: NextRequest) {
  try {
    const admin = await checkAdminAccess();
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const metric = searchParams.get("metric") || "overview";
    const period = searchParams.get("period") || "30d";

    // Calculate date range
    const now = new Date();
    const getPeriodDate = (days: number) => {
      const d = new Date(now);
      d.setDate(d.getDate() - days);
      return d;
    };

    let periodDays = 30;
    if (period === "7d") periodDays = 7;
    if (period === "90d") periodDays = 90;
    if (period === "1y") periodDays = 365;

    const periodDate = getPeriodDate(periodDays);

    if (metric === "overview") {
      const totalUsers = await User.countDocuments();
      const activeUsers = await User.countDocuments({ status: "active" });
      const adminCount = await User.countDocuments({ role: "admin" });
      const moderatorCount = await User.countDocuments({ role: "moderator" || "staff" });
      const pendingReports = await Report.countDocuments({ status: "pending" });
      const resolvedReports = await Report.countDocuments({ status: "resolved" });

      const usersThisPeriod = await User.countDocuments({
        createdAt: { $gte: periodDate },
      });

      return NextResponse.json({
        success: true,
        data: {
          totalUsers,
          activeUsers,
          adminCount,
          moderatorCount,
          usersThisPeriod,
          pendingReports,
          resolvedReports,
          activeRate: ((activeUsers / totalUsers) * 100).toFixed(2),
        },
      });
    }

    if (metric === "user-growth") {
      const months = [];
      for (let i = 11; i >= 0; i--) {
        const date = new Date(now);
        date.setMonth(date.getMonth() - i);
        const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
        const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 1);

        const count = await User.countDocuments({
          createdAt: { $gte: startOfMonth, $lt: endOfMonth },
        });

        months.push({
          month: date.toLocaleString("default", { month: "short" }),
          count,
        });
      }

      return NextResponse.json({ success: true, data: months });
    }

    if (metric === "reports") {
      const reasonStats = await Report.aggregate([
        {
          $group: {
            _id: "$reason",
            count: { $sum: 1 },
          },
        },
        {
          $sort: { count: -1 },
        },
      ]);

      const priorityStats = await Report.aggregate([
        {
          $group: {
            _id: "$priority",
            count: { $sum: 1 },
          },
        },
      ]);

      return NextResponse.json({
        success: true,
        data: {
          byReason: reasonStats,
          byPriority: priorityStats,
        },
      });
    }

    if (metric === "user-roles") {
      const roleStats = await User.aggregate([
        {
          $group: {
            _id: "$role",
            count: { $sum: 1 },
          },
        },
      ]);

      return NextResponse.json({ success: true, data: roleStats });
    }

    if (metric === "user-status") {
      const statusStats = await User.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]);

      return NextResponse.json({ success: true, data: statusStats });
    }

    return NextResponse.json(
      { success: false, error: "Unknown metric" },
      { status: 400 }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
