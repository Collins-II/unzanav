import mongoose, { Schema } from "mongoose";
import { connectToDatabase } from "@/lib/database";
import Programme from "@/lib/database/models/Programme";
import Room from "@/lib/database/models/Room";
import User from "@/lib/database/models/User";

const departmentSchema = new Schema({ code: String, name: String }, { collection: "departments", strict: false });
const courseSchema = new Schema({ code: String, title: String }, { collection: "courses", strict: false });
const timetableSchema = new Schema({
  status: String,
  studentIds: { type: [Schema.Types.ObjectId], select: false },
  department: Schema.Types.ObjectId,
  course: Schema.Types.ObjectId,
  room: Schema.Types.ObjectId,
  dayOfWeek: Number,
  startTime: String,
}, { collection: "timetableallocations", strict: false });
const announcementSchema = new Schema({ status: String, title: String, message: String, priority: String, createdAt: Date }, { collection: "announcements", strict: false });
const eventRoomSchema = new Schema({ code: String, name: String, building: String, capacity: Number, spaceType: String }, { collection: "rooms", strict: false });
const campusEventSchema = new Schema({
  title: String, description: String, category: String, audience: String,
  academicYear: String, semester: String, room: Schema.Types.ObjectId,
  startTime: Date, endTime: Date, expectedAttendees: Number, organizer: String, contact: String,
  status: String, publishedAt: Date, createdAt: Date,
}, { collection: "campusevents", strict: false });

const Department = mongoose.models.StudentCampusDepartment || mongoose.model("StudentCampusDepartment", departmentSchema);
const Course = mongoose.models.StudentCampusCourse || mongoose.model("StudentCampusCourse", courseSchema);
const Timetable = mongoose.models.StudentCampusTimetable || mongoose.model("StudentCampusTimetable", timetableSchema);
const Announcement = mongoose.models.StudentCampusAnnouncement || mongoose.model("StudentCampusAnnouncement", announcementSchema);
const EventRoom = mongoose.models.StudentCampusEventRoom || mongoose.model("StudentCampusEventRoom", eventRoomSchema);
const CampusEvent = mongoose.models.StudentCampusEvent || mongoose.model("StudentCampusEvent", campusEventSchema);

export async function activeCampusStudent(studentId: string) {
  await connectToDatabase();
  return User.findOne({ studentId: studentId.trim().toUpperCase(), role: "student", status: "active" })
    .select("_id mainCourse electiveCourses").lean();
}

export async function campusProgrammes() {
  await connectToDatabase();
  const programmes = await Programme.find().populate({ path: "department", model: Department, select: "code name" })
    .populate({ path: "courses", model: Course, select: "code title" })
    .select("code name department campus courses").sort({ name: 1 }).lean();
  return { programmes };
}

export async function campusData(studentId?: mongoose.Types.ObjectId) {
  await connectToDatabase();
  const [timetable, announcements, departments] = await Promise.all([
    Timetable.find({ status: "published", ...(studentId ? { studentIds: studentId } : {}) })
      .populate({ path: "department", model: Department, select: "code name" })
      .populate({ path: "course", model: Course, select: "code title" })
      .populate({ path: "room", model: Room, select: "name building" })
      .sort({ dayOfWeek: 1, startTime: 1 }).lean(),
    Announcement.find({ status: "published" }).select("title message priority createdAt").sort({ createdAt: -1 }).lean(),
    Department.find().select("code name").sort({ code: 1 }).lean(),
  ]);
  const selection = studentId ? await User.findById(studentId).select("mainCourse electiveCourses").lean() : null;
  const courseIds = selection ? [selection.mainCourse, ...(selection.electiveCourses ?? [])].filter(Boolean) : [];
  const selectedCourses = courseIds.length
    ? await Course.find({ _id: { $in: courseIds } }).select("_id code title").sort({ code: 1 }).lean()
    : [];
  const selectedById = new Map(selectedCourses.map((course) => [String(course._id), course]));
  return {
    timetable, announcements, departments,
    courseSelection: {
      mainCourse: selection?.mainCourse ? selectedById.get(String(selection.mainCourse)) ?? null : null,
      electiveCourses: (selection?.electiveCourses ?? []).map((course) => selectedById.get(String(course))).filter(Boolean),
    },
  };
}

export async function upcomingCampusEvents(limit = 100) {
  await connectToDatabase();
  return CampusEvent.find({ status: "published", endTime: { $gt: new Date() } })
    .populate({ path: "room", model: EventRoom, select: "code name building capacity spaceType" })
    .select("title description category audience academicYear semester room startTime endTime expectedAttendees organizer contact publishedAt")
    .sort({ startTime: 1 })
    .limit(limit)
    .lean();
}
