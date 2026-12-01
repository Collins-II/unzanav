import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/database";
import AuditLog from "@/lib/database/models/AuditLog";
import { checkAdminAccess } from "@/lib/admin";

export async function GET(request: NextRequest) {
  try {
    const admin = await checkAdminAccess();
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const adminId = searchParams.get("adminId");
    const resourceType = searchParams.get("resourceType");
    const action = searchParams.get("action");

    const filter: Record<string, any> = {};
    if (adminId) filter.adminId = adminId;
    if (resourceType) filter.resourceType = resourceType;
    if (action) filter.action = action;

    const skip = (page - 1) * limit;
    const logs = await AuditLog.find(filter)
      .populate("adminId", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await AuditLog.countDocuments(filter);

    return NextResponse.json({
      success: true,
      data: logs,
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
