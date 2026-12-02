import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/database";
import { checkAdminAccess, logAdminAction } from "@/lib/admin";

// Store platform settings in memory (in production, use a database)
const platformSettings: Record<string, any> = {
  maintenanceMode: false,
  registrationEnabled: true,
  maxUsersPerDay: 1000,
  apiRateLimit: 1000,
  emailNotificationsEnabled: true,
  pushNotificationsEnabled: true,
};

export async function GET(request: NextRequest) {
  try {
    const admin = await checkAdminAccess();

    return NextResponse.json({
      success: true,
      data: platformSettings,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 401 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const admin = await checkAdminAccess();
    const body = await request.json();

    const changes: Record<string, { before: any; after: any }> = {};

    for (const [key, value] of Object.entries(body)) {
      if (key in platformSettings) {
        changes[key] = {
          before: platformSettings[key],
          after: value,
        };
        platformSettings[key] = value;
      }
    }

    await connectToDatabase();

    await logAdminAction({
      adminId: admin._id.toString(),
      action: "update_settings",
      resourceType: "settings",
      changes,
      status: "success",
      ipAddress: request.headers.get("x-forwarded-for") || "unknown",
      userAgent: request.headers.get("user-agent") || undefined,
    });

    return NextResponse.json({
      success: true,
      data: platformSettings,
      message: "Settings updated successfully",
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
