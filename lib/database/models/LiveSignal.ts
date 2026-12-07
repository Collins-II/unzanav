import mongoose, { Schema } from "mongoose";
import { MAX_LIVE_SIGNAL_BYTES, type LiveSignalType } from "@/lib/live-room";

export interface ILiveSignal {
  conversation: mongoose.Types.ObjectId;
  from: mongoose.Types.ObjectId;
  to: mongoose.Types.ObjectId;
  type: LiveSignalType;
  payload: string;
  createdAt: Date;
}

const liveSignalSchema = new Schema<ILiveSignal>(
  {
    conversation: { type: Schema.Types.ObjectId, ref: "Conversation", required: true },
    from: { type: Schema.Types.ObjectId, required: true },
    to: { type: Schema.Types.ObjectId, required: true },
    type: { type: String, enum: ["offer", "answer", "ice"], required: true },
    payload: { type: String, required: true, maxlength: MAX_LIVE_SIGNAL_BYTES },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

liveSignalSchema.index({ conversation: 1, to: 1, _id: 1 });
// Undelivered signals (closed tabs, crashed peers) are discarded by MongoDB.
liveSignalSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 });

const LiveSignal = (mongoose.models.LiveSignal as mongoose.Model<ILiveSignal> | undefined)
  || mongoose.model<ILiveSignal>("LiveSignal", liveSignalSchema);

export default LiveSignal;
