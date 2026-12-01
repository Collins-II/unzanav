import mongoose, { Schema, type Document } from "mongoose";

export interface IContentReport extends Document<mongoose.Types.ObjectId> {
  contentId: string;
  contentType: "job-posting" | "profile" | "comment" | "review" | "message";
  reportedByUserId: mongoose.Types.ObjectId;
  reason:
    | "harassment"
    | "spam"
    | "inappropriate-content"
    | "fake-profile"
    | "discrimination"
    | "other";
  description: string;
  status: "pending" | "investigating" | "resolved" | "dismissed" | "escalated";
  priority: "low" | "medium" | "high" | "critical";
  resolution?: string;
  resolvedBy?: mongoose.Types.ObjectId;
  evidence?: string[];
  tags: string[];
  actions: Array<{
    type: "hide" | "remove" | "warn-user" | "suspend" | "ban" | "note";
    timestamp: Date;
    performedBy: mongoose.Types.ObjectId;
    details?: string;
  }>;
  escalatedTo?: mongoose.Types.ObjectId;
  relatedReports?: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const contentReportSchema = new Schema<IContentReport>(
  {
    contentId: {
      type: String,
      required: true,
      index: true,
    },
    contentType: {
      type: String,
      enum: [
        "job-posting",
        "profile",
        "comment",
        "review",
        "message",
      ],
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
      enum: [
        "harassment",
        "spam",
        "inappropriate-content",
        "fake-profile",
        "discrimination",
        "other",
      ],
      required: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["pending", "investigating", "resolved", "dismissed", "escalated"],
      default: "pending",
      index: true,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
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
    tags: [
      {
        type: String,
        trim: true,
        index: true,
      },
    ],
    actions: [
      {
        type: {
          type: String,
          enum: ["hide", "remove", "warn-user", "suspend", "ban", "note"],
        },
        timestamp: {
          type: Date,
          default: Date.now,
        },
        performedBy: {
          type: Schema.Types.ObjectId,
          ref: "User",
        },
        details: String,
      },
    ],
    escalatedTo: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    relatedReports: [
      {
        type: Schema.Types.ObjectId,
        ref: "ContentReport",
      },
    ],
  },
  { timestamps: true }
);

const ContentReport =
  (mongoose.models
    .ContentReport as mongoose.Model<IContentReport> | undefined) ||
  mongoose.model<IContentReport>("ContentReport", contentReportSchema);

export default ContentReport;
