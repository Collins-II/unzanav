import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const referralSchema = new Schema({
  application: { type: Schema.Types.ObjectId, ref: "Application", required: true, index: true },
  student: { type: Schema.Types.ObjectId, ref: "User", required: true },
  alumni: { type: Schema.Types.ObjectId, ref: "User", required: true },
  status: { type: String, enum: ["pending", "shared", "declined", "revoked"], default: "pending" },
  recommendation: { type: String, maxlength: 3000 },
}, { timestamps: true });

referralSchema.index({ application: 1, alumni: 1 }, { unique: true });

export default (mongoose.models.AlumniReferral as Model<InferSchemaType<typeof referralSchema>> | undefined) ||
  mongoose.model("AlumniReferral", referralSchema);
