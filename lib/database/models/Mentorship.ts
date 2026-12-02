import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const mentorProfileSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  available: { type: Boolean, default: false },
  expertise: { type: String, required: true, maxlength: 200 },
  bio: { type: String, required: true, maxlength: 1000 },
}, { timestamps: true });

const mentorshipRequestSchema = new Schema({
  mentor: { type: Schema.Types.ObjectId, ref: "User", required: true },
  mentee: { type: Schema.Types.ObjectId, ref: "User", required: true },
  message: { type: String, required: true, maxlength: 1000 },
  status: { type: String, enum: ["pending", "accepted", "declined", "ended"], default: "pending" },
}, { timestamps: true });
mentorshipRequestSchema.index({ mentor: 1, mentee: 1 }, { unique: true });

export const MentorProfile = (mongoose.models.MentorProfile as Model<InferSchemaType<typeof mentorProfileSchema>> | undefined) ||
  mongoose.model("MentorProfile", mentorProfileSchema);
export const MentorshipRequest = (mongoose.models.MentorshipRequest as Model<InferSchemaType<typeof mentorshipRequestSchema>> | undefined) ||
  mongoose.model("MentorshipRequest", mentorshipRequestSchema);
