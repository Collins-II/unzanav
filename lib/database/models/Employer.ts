import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const employerSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  passwordHash: { type: String, required: true, select: false },
  company: { type: Schema.Types.ObjectId, ref: "Company", required: true },
  active: { type: Boolean, default: true },
  sessionVersion: { type: Number, default: 0 },
  failedLogins: { type: Number, default: 0, select: false },
  lockedUntil: { type: Date, select: false },
}, { timestamps: true });

export type EmployerDoc = InferSchemaType<typeof employerSchema>;
const Employer = (mongoose.models.EmployerAccount as Model<EmployerDoc> | undefined) ??
  mongoose.model<EmployerDoc>("EmployerAccount", employerSchema, "employeraccounts");
export default Employer;
