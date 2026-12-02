import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const demographicConsentSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  ageBand: { type: String, enum: ["under-18", "18-24", "25-34", "35+"], required: true },
  expiresAt: { type: Date, required: true },
}, { timestamps: true });

demographicConsentSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default (mongoose.models.DemographicConsent as Model<InferSchemaType<typeof demographicConsentSchema>> | undefined) ||
  mongoose.model("DemographicConsent", demographicConsentSchema);
