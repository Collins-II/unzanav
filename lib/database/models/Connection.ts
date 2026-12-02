import mongoose, { Schema, type Document } from "mongoose";

export interface IConnection extends Document<mongoose.Types.ObjectId> {
  user1: mongoose.Types.ObjectId;
  user2: mongoose.Types.ObjectId;
  status: "active" | "inactive";
  createdAt: Date;
  updatedAt: Date;
}

const connectionSchema = new Schema<IConnection>(
  {
    user1: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    user2: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Ensure only one connection per pair
connectionSchema.index(
  { user1: 1, user2: 1 },
  { unique: true, partialFilterExpression: { user1: { $type: "objectId" }, user2: { $type: "objectId" } } }
);

connectionSchema.index({ user1: 1, status: 1 });
connectionSchema.index({ user2: 1, status: 1 });

export default mongoose.models.Connection ||
  mongoose.model<IConnection>("Connection", connectionSchema);
