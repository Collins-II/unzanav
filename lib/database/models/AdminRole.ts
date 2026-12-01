import mongoose, { Schema, type Document } from "mongoose";

export interface IAdminRole extends Document<mongoose.Types.ObjectId> {
  name: string;
  description: string;
  permissions: Array<{
    resource: string;
    action: "create" | "read" | "update" | "delete" | "moderate" | "approve";
  }>;
  isActive: boolean;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const adminRoleSchema = new Schema<IAdminRole>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      trim: true,
    },
    permissions: [
      {
        resource: {
          type: String,
          required: true,
          enum: [
            "users",
            "reports",
            "analytics",
            "settings",
            "audit-logs",
            "system-health",
            "content",
            "roles",
          ],
        },
        action: {
          type: String,
          required: true,
          enum: ["create", "read", "update", "delete", "moderate", "approve"],
        },
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

const AdminRole =
  (mongoose.models.AdminRole as mongoose.Model<IAdminRole> | undefined) ||
  mongoose.model<IAdminRole>("AdminRole", adminRoleSchema);

export default AdminRole;
