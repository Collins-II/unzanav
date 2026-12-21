import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { activeCampusStudent, campusData } from "@/lib/admin-campus-data";
import { apiErrorResponse } from "@/lib/database/errors";

export const dynamic = "force-dynamic";
export async function GET() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "student" || !session.user.id || !session.user.studentId) {
    return NextResponse.json({ error: "Sign in with a student account." }, { status: 401 });
  }
  try {
    const student = await activeCampusStudent(session.user.studentId);
    if (!student) return NextResponse.json({ error: "Active student account not found.", code: "STUDENT_NOT_FOUND" }, { status: 404, headers: { "Cache-Control": "private, no-store" } });
    return NextResponse.json(await campusData(student._id), { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const response = apiErrorResponse(error, "personal-timetable.get", "Unable to load your timetable.");
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
}
