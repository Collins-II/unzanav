import { NextResponse } from "next/server";
import { IbError, syncStudent } from "@/lib/internbridge";
import { getStudentSession } from "@/lib/student-session";

/** Pushes the signed-in student's profile (and consented academic results) to InternBridge. */
export async function POST() {
  const student = await getStudentSession();
  if (!student) return NextResponse.json({ error: "Student sign-in required." }, { status: 401 });
  try {
    return NextResponse.json(await syncStudent(student.id, student.studentId), { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof IbError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("POST /api/internbridge/sync:", error);
    return NextResponse.json({ error: "Could not sync your profile." }, { status: 500 });
  }
}
