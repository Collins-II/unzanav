import mongoose, { Schema, type Document } from "mongoose";

export interface IConnectionRequest extends Document<mongoose.Types.ObjectId> {
  sender: mongoose.Types.ObjectId;
  recipient: mongoose.Types.ObjectId;
  status: "pending" | "accepted" | "rejected" | "blocked";
  message?: string;
  rejectedAt?: Date;
  acceptedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const connectionRequestSchema = new Schema<IConnectionRequest>(
  {
    sender: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    recipient: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "blocked"],
      default: "pending",
      index: true,
    },
    message: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    rejectedAt: Date,
    acceptedAt: Date,
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate connection requests
connectionRequestSchema.index(
  { sender: 1, recipient: 1 },
  { unique: true, sparse: true, partialFilterExpression: { status: "pending" } }
);

connectionRequestSchema.index({ recipient: 1, status: 1, createdAt: -1 });
connectionRequestSchema.index({ sender: 1, createdAt: -1 });

export default mongoose.models.ConnectionRequest ||
  mongoose.model<IConnectionRequest>("ConnectionRequest", connectionRequestSchema);
