import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const trainingSchema = new Schema({
  company: { type: Schema.Types.ObjectId, ref: "Company", required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, required: true, trim: true, maxlength: 5000 },
  location: { type: String, required: true, trim: true, maxlength: 500 },
  startsAt: { type: Date, required: true },
  capacity: { type: Number, required: true, min: 1, max: 1000 },
  status: { type: String, enum: ["open", "closed"], default: "open" },
  attendees: [{ type: Schema.Types.ObjectId, ref: "User" }],
  certificates: [{
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    issuedAt: { type: Date, required: true },
  }],
}, { timestamps: true });

export default (mongoose.models.Training as Model<InferSchemaType<typeof trainingSchema>> | undefined) ||
  mongoose.model("Training", trainingSchema);
