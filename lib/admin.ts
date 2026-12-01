import { getServerSession } from "next-auth/next";
import { authOptions } from "./authOptions";
import { connectToDatabase } from "./database";
import User from "./database/models/User";
import AuditLog from "./database/models/AuditLog";

export async function checkAdminAccess() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    throw new Error("Unauthorized: Not logged in");
  }

  await connectToDatabase();
  const user = await User.findOne({ email: session.user.email });

  if (!user || user.role !== "admin") {
    throw new Error("Unauthorized: Admin access required");
  }

  return user;
}

export async function checkModeratorAccess() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    throw new Error("Unauthorized: Not logged in");
  }

  await connectToDatabase();
  const user = await User.findOne({ email: session.user.email });

  if (!user || (user.role !== "admin" && user.role !== "moderator")) {
    throw new Error("Unauthorized: Moderator access required");
  }

  return user;
}

export interface AuditLogParams {
  adminId: string;
  action: string;
  resourceType: "user" | "report" | "content" | "settings" | "role";
  resourceId?: string;
  changes?: Record<string, { before: any; after: any }>;
  status?: "success" | "failed";
  ipAddress?: string;
  userAgent?: string;
}

export async function logAdminAction(params: AuditLogParams) {
  try {
    await connectToDatabase();
    await AuditLog.create({
      adminId: params.adminId,
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId,
      changes: params.changes || {},
      status: params.status || "success",
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });
  } catch (error) {
    console.error("Failed to log admin action:", error);
  }
}

export interface GetAuditLogsParams {
  adminId?: string;
  resourceType?: string;
  limit?: number;
  skip?: number;
}

export async function getAuditLogs(params: GetAuditLogsParams) {
  await connectToDatabase();

  const filter: Record<string, any> = {};
  if (params.adminId) filter.adminId = params.adminId;
  if (params.resourceType) filter.resourceType = params.resourceType;

  const logs = await AuditLog.find(filter)
    .sort({ createdAt: -1 })
    .limit(params.limit || 100)
    .skip(params.skip || 0)
    .populate("adminId", "name email");

  const total = await AuditLog.countDocuments(filter);

  return { logs, total };
}
