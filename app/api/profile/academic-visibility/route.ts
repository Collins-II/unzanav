import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";

export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.studentId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch (error) {
      if (error instanceof SyntaxError) {
        return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
      }
      throw error;
    }

    if (!body || typeof body !== "object" || !("shareAcademicStanding" in body) ||
        typeof body.shareAcademicStanding !== "boolean") {
      return NextResponse.json({ error: "shareAcademicStanding must be a boolean" }, { status: 400 });
    }

    const { StudentProfessionalProfile } = await import("@/lib/phase1-models");
    await connectToDatabase();
    await StudentProfessionalProfile.updateOne(
      { studentId: session.user.studentId },
      { $set: { "academicInfo.shareAcademicStanding": body.shareAcademicStanding } },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    return NextResponse.json(
      { shareAcademicStanding: body.shareAcademicStanding },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("Error updating academic visibility:", error);
    return NextResponse.json({ error: "Failed to update academic visibility" }, { status: 500 });
  }
}
