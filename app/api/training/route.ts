import { getServerSession } from "next-auth/next";
import mongoose from "mongoose";
import { z } from "zod";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import Training from "@/lib/database/models/Training";
import { Company } from "@/lib/phase2-models";

const id = z.string().regex(/^[a-f\d]{24}$/i);
const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("enroll"), id }),
  z.object({ action: z.literal("leave"), id }),
]);

async function activeStudent() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "student" || !session.user.id || !mongoose.isValidObjectId(session.user.id)) return null;
  await connectToDatabase();
  return User.exists({ _id: session.user.id, role: "student", status: "active" });
}

export async function GET() {
  try {
    const student = await activeStudent();
    if (!student) return Response.json({ error: "Sign in to view training." }, { status: 401 });
    const workshops = await Training.find({ $or: [{ startsAt: { $gt: new Date() }, status: "open" }, { attendees: student._id }] })
      .populate<{ company: { _id: mongoose.Types.ObjectId; name: string; verified: boolean } | null }>({
        path: "company", select: "name verified",
      }).sort({ startsAt: 1 }).limit(100).lean();
    return Response.json({ workshops: workshops.filter(item => item.company && (item.company.verified || (item.certificates ?? []).some(certificate => String(certificate.user) === String(student._id)))).map(({ attendees, certificates, ...item }) => ({
      ...item, enrolled: attendees.some(attendee => String(attendee) === String(student._id)), attendeeCount: attendees.length,
      certificateIssued: (certificates ?? []).some(certificate => String(certificate.user) === String(student._id)),
    })) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("GET /api/training:", error);
    return Response.json({ error: "Could not load training." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    let body: unknown;
    try { body = await request.json(); } catch (error) {
      if (error instanceof SyntaxError) return Response.json({ error: "Invalid JSON." }, { status: 400 });
      throw error;
    }
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "Check the training details." }, { status: 400 });
    const action = parsed.data;
    {
      const student = await activeStudent();
      if (!student) return Response.json({ error: "Active student sign-in is required." }, { status: 401 });
      const workshop = await Training.findById(action.id).select("company").lean();
      if (!workshop || !await Company.exists({ _id: workshop.company, verified: true })) {
        return Response.json({ error: "Training is unavailable." }, { status: 409 });
      }
      const filter = { _id: action.id, startsAt: { $gt: new Date() } };
      const result = action.action === "enroll"
        ? await Training.updateOne({ ...filter, status: "open", attendees: { $ne: student._id }, $expr: { $lt: [{ $size: "$attendees" }, "$capacity"] } }, { $addToSet: { attendees: student._id } })
        : await Training.updateOne({ ...filter, attendees: student._id }, { $pull: { attendees: student._id } });
      if (!result.matchedCount) return Response.json({ error: "Enrollment is unavailable or has already changed." }, { status: 409 });
    }
    return Response.json({ success: true });
  } catch (error) {
    console.error("POST /api/training:", error);
    return Response.json({ error: "Could not update training." }, { status: 500 });
  }
}
