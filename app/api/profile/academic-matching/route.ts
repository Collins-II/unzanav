import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import { StudentProfessionalProfile } from "@/lib/phase1-models";

export async function PATCH(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== "student" || !session.user.id || !session.user.studentId) {
      return Response.json({ error: "Student sign-in required." }, { status: 401 });
    }
    let body: unknown;
    try { body = await request.json(); } catch (error) {
      if (error instanceof SyntaxError) return Response.json({ error: "Invalid JSON." }, { status: 400 });
      throw error;
    }
    if (!body || typeof body !== "object" || !("enabled" in body) || typeof body.enabled !== "boolean") {
      return Response.json({ error: "enabled must be a boolean." }, { status: 400 });
    }
    await connectToDatabase();
    if (!await User.exists({ _id: session.user.id, studentId: session.user.studentId, role: "student", status: "active" })) {
      return Response.json({ error: "Active student account required." }, { status: 403 });
    }
    await StudentProfessionalProfile.updateOne(
      { studentId: session.user.studentId },
      { $set: { "academicInfo.useAcademicForMatching": body.enabled } },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    return Response.json({ enabled: body.enabled }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("PATCH /api/profile/academic-matching:", error);
    return Response.json({ error: "Could not update academic matching." }, { status: 500 });
  }
}
