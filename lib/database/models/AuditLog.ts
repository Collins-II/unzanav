import mongoose, { Schema, type Document } from "mongoose";

export interface IAuditLog extends Document<mongoose.Types.ObjectId> {
  adminId: mongoose.Types.ObjectId;
  action: string;
  resourceType: "user" | "report" | "content" | "settings" | "role";
  resourceId?: mongoose.Types.ObjectId;
  changes: Record<string, { before: any; after: any }>;
  status: "success" | "failed";
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    adminId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    resourceType: {
      type: String,
      enum: ["user", "report", "content", "settings", "role"],
      required: true,
      index: true,
    },
    resourceId: {
      type: Schema.Types.ObjectId,
    },
    changes: {
      type: Schema.Types.Mixed,
      default: {},
    },
    status: {
      type: String,
      enum: ["success", "failed"],
      default: "success",
    },
    ipAddress: {
      type: String,
      trim: true,
    },
    userAgent: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

const AuditLog = (mongoose.models.AuditLog as mongoose.Model<IAuditLog> | undefined) || mongoose.model<IAuditLog>("AuditLog", auditLogSchema);
export default AuditLog;
