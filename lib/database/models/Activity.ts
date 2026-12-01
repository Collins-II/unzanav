import mongoose, { Schema, type Document } from "mongoose";

export type ActivityType = 
  | "connection_request" 
  | "connection_accepted" 
  | "endorsement_received" 
  | "profile_updated" 
  | "academic_milestone"
  | "joined_circle"
  | "circle_message";

export interface IActivity extends Document<mongoose.Types.ObjectId> {
  user: mongoose.Types.ObjectId;
  actor: mongoose.Types.ObjectId;
  type: ActivityType;
  title: string;
  description?: string;
  relatedId?: {
    userId?: mongoose.Types.ObjectId;
    connectionId?: mongoose.Types.ObjectId;
    endorsementId?: mongoose.Types.ObjectId;
    circleId?: mongoose.Types.ObjectId;
  };
  metadata?: Record<string, unknown>;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const activitySchema = new Schema<IActivity>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    actor: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: [
        "connection_request",
        "connection_accepted",
        "endorsement_received",
        "profile_updated",
        "academic_milestone",
        "joined_circle",
        "circle_message",
      ],
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    relatedId: {
      userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
      connectionId: {
        type: Schema.Types.ObjectId,
        ref: "Connection",
        default: null,
      },
      endorsementId: {
        type: Schema.Types.ObjectId,
        ref: "Endorsement",
        default: null,
      },
      circleId: {
        type: Schema.Types.ObjectId,
        ref: "Conversation",
        default: null,
      },
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

activitySchema.index({ user: 1, createdAt: -1 });
activitySchema.index({ user: 1, isRead: 1, createdAt: -1 });
activitySchema.index({ actor: 1, createdAt: -1 });

export default mongoose.models.Activity ||
  mongoose.model<IActivity>("Activity", activitySchema);
