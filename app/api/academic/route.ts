import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";

type Result = {
  courseCode: string;
  courseName: string;
  academicYear: string;
  semester: string;
  grade: string;
  mark: string;
  releasedAt: Date;
};

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== "student" || !session.user.id || !session.user.studentId) {
      return Response.json({ error: "Student sign-in required." }, { status: 401 });
    }
    const requestedId = new URL(request.url).searchParams.get("studentId");
    if (requestedId && requestedId !== session.user.studentId) {
      return Response.json({ error: "You can only view your own results." }, { status: 403 });
    }
    await connectToDatabase();
    if (!await User.exists({ _id: session.user.id, studentId: session.user.studentId, role: "student", status: "active" })) {
      return Response.json({ error: "Active student account required." }, { status: 403 });
    }
    const studentId = session.user.studentId;
    const results = await mongoose.connection.collection("gradebatches").aggregate<Result>([
      { $match: { status: "released", "rows.studentId": studentId } },
      { $unwind: "$rows" },
      { $match: { "rows.studentId": studentId } },
      { $sort: { releasedAt: -1, _id: -1 } },
      { $group: {
        _id: { courseCode: "$rows.courseCode", academicYear: "$rows.academicYear", semester: "$rows.semester" },
        result: { $first: "$rows" }, releasedAt: { $first: "$releasedAt" },
      } },
      { $project: {
        _id: 0, courseCode: "$result.courseCode", courseName: "$result.courseName",
        academicYear: "$result.academicYear", semester: "$result.semester", grade: "$result.grade",
        mark: "$result.mark", releasedAt: 1,
      } },
      { $sort: { academicYear: -1, semester: -1, courseCode: 1 } },
      { $limit: 501 },
    ]).toArray();
    return Response.json({ results: results.slice(0, 500), hasMore: results.length > 500 }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("GET /api/academic:", error);
    return Response.json({ error: "Could not load academic results." }, { status: 500 });
  }
}

export async function POST() {
  return Response.json({ error: "Legacy academic writes are disabled. Use the admin grade import." }, { status: 410 });
}
