import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const skillAttestationSchema = new Schema({
  application: { type: Schema.Types.ObjectId, ref: "Application", required: true },
  company: { type: Schema.Types.ObjectId, ref: "Company", required: true },
  student: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  studentId: { type: String, required: true, index: true },
  employer: { type: Schema.Types.ObjectId, ref: "EmployerAccount", required: true },
  skillName: { type: String, required: true, maxlength: 100 },
  skillKey: { type: String, required: true },
  status: { type: String, enum: ["pending", "approved", "declined", "revoked"], default: "pending" },
  decidedAt: Date,
}, { timestamps: true });

skillAttestationSchema.index({ application: 1, skillKey: 1 }, { unique: true });
type SkillAttestationDoc = InferSchemaType<typeof skillAttestationSchema>;
export default (mongoose.models.SkillAttestation as Model<SkillAttestationDoc> | undefined) ??
  mongoose.model<SkillAttestationDoc>("SkillAttestation", skillAttestationSchema);
