import mongoose, { Schema, type Document } from "mongoose";

export interface IOnlineStatus extends Document<mongoose.Types.ObjectId> {
  user: mongoose.Types.ObjectId;
  isOnline: boolean;
  lastSeen: Date;
  typingIn?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const onlineStatusSchema = new Schema<IOnlineStatus>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    isOnline: {
      type: Boolean,
      default: false,
      index: true,
    },
    lastSeen: {
      type: Date,
      default: () => new Date(),
    },
    typingIn: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.OnlineStatus ||
  mongoose.model<IOnlineStatus>("OnlineStatus", onlineStatusSchema);
