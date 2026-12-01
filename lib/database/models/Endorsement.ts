import mongoose, { Schema, type Document } from "mongoose";

export interface IEndorsement extends Document<mongoose.Types.ObjectId> {
  endorser: mongoose.Types.ObjectId;
  endorsee: mongoose.Types.ObjectId;
  skill: string;
  level: "beginner" | "intermediate" | "advanced" | "expert";
  createdAt: Date;
  updatedAt: Date;
}

const endorsementSchema = new Schema<IEndorsement>(
  {
    endorser: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    endorsee: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    skill: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    level: {
      type: String,
      enum: ["beginner", "intermediate", "advanced", "expert"],
      default: "intermediate",
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate endorsements for same skill
endorsementSchema.index(
  { endorser: 1, endorsee: 1, skill: 1 },
  { unique: true }
);

endorsementSchema.index({ endorsee: 1, createdAt: -1 });
endorsementSchema.index({ endorser: 1, createdAt: -1 });

export default mongoose.models.Endorsement ||
  mongoose.model<IEndorsement>("Endorsement", endorsementSchema);
