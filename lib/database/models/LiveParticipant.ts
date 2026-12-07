import mongoose, { Schema } from "mongoose";

export interface ILiveParticipant {
  conversation: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  peerId: mongoose.Types.ObjectId;
  lastSeenAt: Date;
}

const liveParticipantSchema = new Schema<ILiveParticipant>({
  conversation: { type: Schema.Types.ObjectId, ref: "Conversation", required: true },
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  peerId: { type: Schema.Types.ObjectId, required: true },
  lastSeenAt: { type: Date, required: true },
});

// One seat per member: rejoining (or a second tab) replaces the previous peer.
liveParticipantSchema.index({ conversation: 1, user: 1 }, { unique: true });
liveParticipantSchema.index({ conversation: 1, lastSeenAt: -1 });
liveParticipantSchema.index({ peerId: 1 }, { unique: true });
// MongoDB removes abandoned seats; the API also filters by freshness because
// the TTL monitor only runs about once a minute.
liveParticipantSchema.index({ lastSeenAt: 1 }, { expireAfterSeconds: 120 });

const LiveParticipant = (mongoose.models.LiveParticipant as mongoose.Model<ILiveParticipant> | undefined)
  || mongoose.model<ILiveParticipant>("LiveParticipant", liveParticipantSchema);

export default LiveParticipant;
