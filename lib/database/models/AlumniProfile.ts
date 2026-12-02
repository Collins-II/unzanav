import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const alumniProfileSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  visible: { type: Boolean, default: false },
  acceptsReferrals: { type: Boolean, default: false },
  role: { type: String, required: true, trim: true, maxlength: 160 },
  company: { type: String, required: true, trim: true, maxlength: 160 },
  story: { type: String, required: true, trim: true, maxlength: 3000 },
}, { timestamps: true });

export default (mongoose.models.AlumniProfile as Model<InferSchemaType<typeof alumniProfileSchema>> | undefined) ||
  mongoose.model("AlumniProfile", alumniProfileSchema);
