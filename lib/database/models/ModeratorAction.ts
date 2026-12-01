import mongoose, { Schema, type Document } from "mongoose";

export interface IModeratorAction extends Document<mongoose.Types.ObjectId> {
  reportId: mongoose.Types.ObjectId;
  actionType: "warn" | "suspend" | "ban" | "unban" | "delete-content" | "verify-profile";
  targetUserId: mongoose.Types.ObjectId;
  moderatorId: mongoose.Types.ObjectId;
  reason: string;
  duration?: number;
  details?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const moderatorActionSchema = new Schema<IModeratorAction>(
  {
    reportId: {
      type: Schema.Types.ObjectId,
      ref: "Report",
      required: true,
      index: true,
    },
    actionType: {
      type: String,
      enum: ["warn", "suspend", "ban", "unban", "delete-content", "verify-profile"],
      required: true,
    },
    targetUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    moderatorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    duration: {
      type: Number,
    },
    details: {
      type: Schema.Types.Mixed,
    },
  },
  { timestamps: true }
);

const ModeratorAction =
  (mongoose.models.ModeratorAction as mongoose.Model<IModeratorAction> | undefined) ||
  mongoose.model<IModeratorAction>("ModeratorAction", moderatorActionSchema);
export default ModeratorAction;
