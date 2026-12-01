import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/database";
import Report from "@/lib/database/models/Report";
import ModeratorAction from "@/lib/database/models/ModeratorAction";
import User from "@/lib/database/models/User";
import { checkModeratorAccess, logAdminAction } from "@/lib/admin";

export async function GET(request: NextRequest) {
  try {
    const admin = await checkModeratorAccess();
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const status = searchParams.get("status") || "pending";
    const priority = searchParams.get("priority");

    const filter: Record<string, any> = { status };
    if (priority) filter.priority = priority;

    const skip = (page - 1) * limit;
    const reports = await Report.find(filter)
      .populate("reportedUserId", "name email studentId")
      .populate("reportedByUserId", "name email")
      .populate("resolvedBy", "name email")
      .sort({ priority: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Report.countDocuments(filter);

    return NextResponse.json({
      success: true,
      data: reports,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 401 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await checkModeratorAccess();
    const body = await request.json();
    const { reportedUserId, reason, description, priority, tags } = body;

    if (!reportedUserId || !reason || !description) {
      return NextResponse.json(
        { success: false, error: "Missing required fields" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const report = new Report({
      reportedUserId,
      reportedByUserId: admin._id,
      reason,
      description,
      priority: priority || "medium",
      tags: tags || [],
      status: "pending",
    });

    await report.save();
    await report.populate("reportedUserId", "name email studentId");
    await report.populate("reportedByUserId", "name email");

    await logAdminAction({
      adminId: admin._id.toString(),
      action: "create_report",
      resourceType: "report",
      resourceId: report._id.toString(),
      status: "success",
      ipAddress: request.headers.get("x-forwarded-for") || request.ip,
      userAgent: request.headers.get("user-agent") || undefined,
    });

    return NextResponse.json({ success: true, data: report });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const admin = await checkModeratorAccess();
    const body = await request.json();
    const { reportId, status, resolution, moderatorAction } = body;

    if (!reportId) {
      return NextResponse.json({ success: false, error: "Report ID required" }, { status: 400 });
    }

    await connectToDatabase();
    const report = await Report.findById(reportId);

    if (!report) {
      return NextResponse.json({ success: false, error: "Report not found" }, { status: 404 });
    }

    const changes: Record<string, { before: any; after: any }> = {};

    if (status) {
      changes.status = { before: report.status, after: status };
      report.status = status;
    }

    if (resolution) {
      changes.resolution = { before: report.resolution, after: resolution };
      report.resolution = resolution;
      report.resolvedBy = admin._id;
    }

    await report.save();

    if (moderatorAction) {
      const action = new ModeratorAction({
        reportId: report._id,
        actionType: moderatorAction.actionType,
        targetUserId: report.reportedUserId,
        moderatorId: admin._id,
        reason: moderatorAction.reason || resolution,
        duration: moderatorAction.duration,
        details: moderatorAction.details,
      });
      await action.save();

      if (moderatorAction.actionType === "suspend" || moderatorAction.actionType === "ban") {
        const user = await User.findById(report.reportedUserId);
        if (user) {
          user.status = moderatorAction.actionType === "ban" ? "inactive" : "inactive";
          await user.save();
        }
      }
    }

    await logAdminAction({
      adminId: admin._id.toString(),
      action: "resolve_report",
      resourceType: "report",
      resourceId: reportId,
      changes,
      status: "success",
      ipAddress: request.headers.get("x-forwarded-for") || request.ip,
      userAgent: request.headers.get("user-agent") || undefined,
    });

    return NextResponse.json({ success: true, data: report });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
