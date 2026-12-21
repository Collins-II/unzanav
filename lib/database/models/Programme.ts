import mongoose, { Schema, type InferSchemaType } from "mongoose";

const schema = new Schema({
  code: { type: String, required: true, unique: true }, name: { type: String, required: true },
  department: { type: Schema.Types.ObjectId, required: true },
  campus: { type: String, enum: ["main", "ridgeway"], required: true },
  courses: { type: [{ type: Schema.Types.ObjectId, ref: "StudentCampusCourse" }], default: [] },
}, { timestamps: true });
const Programme = (mongoose.models.StudentProgramme as mongoose.Model<InferSchemaType<typeof schema>> | undefined) ||
  mongoose.model("StudentProgramme", schema, "programmes");
if (!Programme.schema.path("courses")) Programme.schema.add({
  courses: { type: [{ type: Schema.Types.ObjectId, ref: "StudentCampusCourse" }], default: [] },
});
export default Programme;
