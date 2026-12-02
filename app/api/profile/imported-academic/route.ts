import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import { StudentProfessionalProfile } from "@/lib/phase1-models";
import { getImportedAcademic } from "@/lib/imported-academic";

async function activeStudent() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "student" || !session.user.id || !session.user.studentId) {
    return null;
  }
  await connectToDatabase();
  const exists = await User.exists({
    _id: session.user.id, studentId: session.user.studentId, role: "student", status: "active",
  });
  return exists ? session.user.studentId : null;
}

export async function GET() {
  try {
    const studentId = await activeStudent();
    if (!studentId) return Response.json({ error: "Active student sign-in required." }, { status: 401 });
    const [record, profile] = await Promise.all([
      getImportedAcademic(studentId),
      StudentProfessionalProfile.findOne({ studentId }).select("academicInfo.shareImportedAcademic").lean(),
    ]);
    return Response.json({ record, sharing: profile?.academicInfo?.shareImportedAcademic === true }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("GET /api/profile/imported-academic:", error);
    return Response.json({ error: "Could not load imported academic record." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const studentId = await activeStudent();
    if (!studentId) return Response.json({ error: "Active student sign-in required." }, { status: 401 });
    let body: unknown;
    try { body = await request.json(); } catch (error) {
      if (error instanceof SyntaxError) return Response.json({ error: "Invalid JSON." }, { status: 400 });
      throw error;
    }
    if (!body || typeof body !== "object" || !("sharing" in body) || typeof body.sharing !== "boolean") {
      return Response.json({ error: "sharing must be a boolean." }, { status: 400 });
    }
    if (body.sharing && !await getImportedAcademic(studentId)) {
      return Response.json({ error: "An imported academic record is required before sharing." }, { status: 400 });
    }
    await StudentProfessionalProfile.updateOne(
      { studentId },
      { $set: { "academicInfo.shareImportedAcademic": body.sharing } },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    return Response.json({ sharing: body.sharing }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("PATCH /api/profile/imported-academic:", error);
    return Response.json({ error: "Could not update imported academic sharing." }, { status: 500 });
  }
}
