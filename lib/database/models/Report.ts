import mongoose, { Schema, type Document } from "mongoose";

export interface IReport extends Document<mongoose.Types.ObjectId> {
  reportedUserId: mongoose.Types.ObjectId;
  reportedByUserId: mongoose.Types.ObjectId;
  reason: "harassment" | "spam" | "inappropriate-content" | "fake-profile" | "other";
  description: string;
  status: "pending" | "investigating" | "resolved" | "dismissed";
  resolution?: string;
  resolvedBy?: mongoose.Types.ObjectId;
  evidence?: string[];
  priority: "low" | "medium" | "high";
  tags: string[];
  relatedReports?: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const reportSchema = new Schema<IReport>(
  {
    reportedUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    reportedByUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    reason: {
      type: String,
      enum: ["harassment", "spam", "inappropriate-content", "fake-profile", "other"],
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["pending", "investigating", "resolved", "dismissed"],
      default: "pending",
      index: true,
    },
    resolution: {
      type: String,
      trim: true,
    },
    resolvedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    evidence: [
      {
        type: String,
        trim: true,
      },
    ],
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
      index: true,
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    relatedReports: [
      {
        type: Schema.Types.ObjectId,
        ref: "Report",
      },
    ],
  },
  { timestamps: true }
);

const Report = (mongoose.models.Report as mongoose.Model<IReport> | undefined) || mongoose.model<IReport>("Report", reportSchema);
export default Report;
