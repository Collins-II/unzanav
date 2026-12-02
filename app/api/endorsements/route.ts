import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { z } from "zod";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import { Connection, Endorsement, StudentProfessionalProfile } from "@/lib/phase1-models";

const schema = z.object({ to: z.string().trim().min(1).max(64), skillName: z.string().trim().min(1).max(100) });

async function viewer() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "student" || !session.user.id || !session.user.studentId) return null;
  await connectToDatabase();
  return await User.exists({ _id: session.user.id, studentId: session.user.studentId, role: "student", status: "active" })
    ? session.user.studentId : null;
}

async function visibleProfile(to: string, from: string) {
  if (!await User.exists({ studentId: to, role: "student", status: "active" })) return null;
  const profile = await StudentProfessionalProfile.findOne({ studentId: to }).lean();
  if (!profile) return null;
  if (to === from || profile.professionalProfile?.visibility === "public") return profile;
  if (profile.professionalProfile?.visibility === "friends" && await Connection.exists({
    status: "connected", $or: [{ from, to }, { from: to, to: from }],
  })) return profile;
  return null;
}

export async function GET(request: Request) {
  try {
    const from = await viewer();
    if (!from) return Response.json({ error: "Active student sign-in is required." }, { status: 401 });
    const to = new URL(request.url).searchParams.get("to") || from;
    if (!await visibleProfile(to, from)) return Response.json({ error: "Profile unavailable." }, { status: 404 });
    const endorsements = await Endorsement.find({ to, from }).select("from skillName").limit(500).lean();
    return Response.json({ endorsements, studentId: from }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("GET /api/endorsements:", error);
    return Response.json({ error: "Could not load endorsements." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const from = await viewer();
    if (!from) return Response.json({ error: "Active student sign-in is required." }, { status: 401 });
    let body: unknown;
    try { body = await request.json(); } catch (error) {
      if (error instanceof SyntaxError) return Response.json({ error: "Invalid JSON." }, { status: 400 });
      throw error;
    }
    const parsed = schema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "Invalid endorsement." }, { status: 400 });
    const { to, skillName } = parsed.data;
    if (to === from) return Response.json({ error: "You cannot endorse yourself." }, { status: 400 });
    await Endorsement.init();
    const profile = await visibleProfile(to, from);
    if (!profile?.skills.some(skill => skill.name === skillName)) return Response.json({ error: "Skill or profile unavailable." }, { status: 404 });
    await mongoose.connection.transaction(async session => {
      await Endorsement.create([{ from, to, skillName }], { session });
      const updated = await StudentProfessionalProfile.updateOne(
        { studentId: to, "skills.name": skillName },
        { $inc: { "statistics.endorsementsReceived": 1, "skills.$.endorsements": 1 }, $addToSet: { "skills.$.endorsedBy": from } },
        { session }
      );
      if (!updated.matchedCount) throw new Error("Skill was removed while endorsing.");
    });
    return Response.json({ success: true }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) return Response.json({ error: "You already endorsed this skill." }, { status: 409 });
    console.error("POST /api/endorsements:", error);
    return Response.json({ error: "Could not save endorsement." }, { status: 500 });
  }
}
