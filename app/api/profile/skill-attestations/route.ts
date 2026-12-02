import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import SkillAttestation from "@/lib/database/models/SkillAttestation";
import "@/lib/phase2-models";

async function activeStudent() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "student" || !session.user.id || !session.user.studentId) return null;
  await connectToDatabase();
  return await User.exists({ _id: session.user.id, studentId: session.user.studentId, role: "student", status: "active" }) ? session.user.id : null;
}

export async function GET() {
  try {
    const student = await activeStudent();
    if (!student) return Response.json({ error: "Active student sign-in required." }, { status: 401 });
    const attestations = await SkillAttestation.find({ student }).select("skillName status createdAt company")
      .populate("company", "name").sort({ createdAt: -1 }).limit(100).lean();
    return Response.json({ attestations }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("GET /api/profile/skill-attestations:", error);
    return Response.json({ error: "Could not load skill verifications." }, { status: 500 });
  }
}

const schema = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i), action: z.enum(["approve", "decline", "revoke"]) });
export async function PATCH(request: Request) {
  try {
    const student = await activeStudent();
    if (!student) return Response.json({ error: "Active student sign-in required." }, { status: 401 });
    let body: unknown;
    try { body = await request.json(); } catch (error) {
      if (error instanceof SyntaxError) return Response.json({ error: "Invalid JSON." }, { status: 400 });
      throw error;
    }
    const parsed = schema.safeParse(body);
    if (!parsed.success || !mongoose.isValidObjectId(parsed.data.id)) return Response.json({ error: "Invalid verification action." }, { status: 400 });
    const { id, action } = parsed.data;
    const status = action === "approve" ? "approved" : action === "decline" ? "declined" : "revoked";
    const allowed = action === "approve" ? ["pending", "declined", "revoked"] : action === "decline" ? ["pending"] : ["approved"];
    const updated = await SkillAttestation.updateOne(
      { _id: id, student, status: { $in: allowed } }, { $set: { status, decidedAt: new Date() } }
    );
    if (!updated.matchedCount) return Response.json({ error: "Verification not found or action unavailable." }, { status: 409 });
    return Response.json({ success: true });
  } catch (error) {
    console.error("PATCH /api/profile/skill-attestations:", error);
    return Response.json({ error: "Could not update skill verification." }, { status: 500 });
  }
}
