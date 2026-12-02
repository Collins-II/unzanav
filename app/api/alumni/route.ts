import { getServerSession } from "next-auth/next";
import mongoose from "mongoose";
import { z } from "zod";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import AlumniProfile from "@/lib/database/models/AlumniProfile";

const profileSchema = z.object({
  visible: z.boolean(),
  acceptsReferrals: z.boolean().default(false),
  role: z.string().trim().min(1).max(160),
  company: z.string().trim().min(1).max(160),
  story: z.string().trim().min(1).max(3000),
});

async function student() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "student" || !session.user.id || !mongoose.isValidObjectId(session.user.id)) return null;
  await connectToDatabase();
  return User.findOne({ _id: session.user.id, role: "student", status: "active" }).select("alumniVerified").lean();
}

export async function GET() {
  try {
    const account = await student();
    if (!account) return Response.json({ error: "Active student sign-in is required." }, { status: 401 });
    const [profile, profiles] = await Promise.all([
      AlumniProfile.findOne({ user: account._id }).lean(),
      AlumniProfile.find({ visible: true }).populate<{ user: { _id: mongoose.Types.ObjectId; name: string } | null }>({
        path: "user", select: "name", match: { alumniVerified: true, status: "active", role: "student" },
      }).sort({ updatedAt: -1 }).limit(100).lean(),
    ]);
    return Response.json({ verified: account.alumniVerified === true, profile, alumni: profiles.filter(item => item.user) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("GET /api/alumni:", error);
    return Response.json({ error: "Could not load the alumni network." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const account = await student();
    if (!account?.alumniVerified) return Response.json({ error: "Administrator-verified alumni status is required." }, { status: 403 });
    let body: unknown;
    try { body = await request.json(); } catch (error) {
      if (error instanceof SyntaxError) return Response.json({ error: "Invalid JSON." }, { status: 400 });
      throw error;
    }
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "Check your alumni profile details." }, { status: 400 });
    await AlumniProfile.findOneAndUpdate({ user: account._id }, { $set: parsed.data }, { upsert: true, runValidators: true });
    return Response.json({ success: true });
  } catch (error) {
    console.error("POST /api/alumni:", error);
    return Response.json({ error: "Could not save your alumni profile." }, { status: 500 });
  }
}
