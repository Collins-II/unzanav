import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/database";
import { IbError, listApplications, submitApplication, toExternalId } from "@/lib/internbridge";
import { getStudentSession } from "@/lib/student-session";

export async function GET() {
  const student = await getStudentSession();
  if (!student) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  try {
    const data = await listApplications(toExternalId(student.studentId));
    return NextResponse.json({ success: true, data }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const status = error instanceof IbError ? error.status : 500;
    return NextResponse.json({ success: false, error: error instanceof IbError ? error.message : "Failed to fetch applications" }, { status });
  }
}

export async function POST(req: NextRequest) {
  const student = await getStudentSession();
  if (!student) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ success: false, error: "Invalid JSON" }, { status: 400 }); }
  const { opportunityId, coverLetter } = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const id = typeof opportunityId === "number" ? opportunityId : Number(opportunityId);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ success: false, error: "A valid opportunity is required" }, { status: 400 });
  if (coverLetter != null && typeof coverLetter !== "string") return NextResponse.json({ success: false, error: "Cover letter must be text" }, { status: 400 });
  try {
    const { application, performanceSyncFailed } = await submitApplication(student.id, student.studentId, id, coverLetter?.trim().slice(0, 2000) || null);
    const warnings: string[] = [];
    if (performanceSyncFailed) warnings.push("performance_sync_failed");
    try {
      await connectToDatabase();
      const { StudentProfessionalProfile } = await import("@/lib/phase1-models");
      await StudentProfessionalProfile.updateOne(
        { studentId: student.studentId }, { $addToSet: { awards: "first_application" } },
        { upsert: true, setDefaultsOnInsert: true },
      );
    } catch (error) {
      console.error("Could not award first application milestone:", error);
      warnings.push("achievement_update_failed");
    }
    return NextResponse.json({ success: true, data: application, warnings, message: "Application submitted successfully" }, { status: 201 });
  } catch (error) {
    if (error instanceof IbError) return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    console.error("POST /api/applications:", error);
    return NextResponse.json({ success: false, error: "Failed to submit application" }, { status: 500 });
  }
}
