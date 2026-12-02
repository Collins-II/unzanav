import { getServerSession } from "next-auth/next";
import mongoose from "mongoose";
import { z } from "zod";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import { MentorProfile, MentorshipRequest } from "@/lib/database/models/Mentorship";

const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("profile"), available: z.boolean(), expertise: z.string().trim().min(1).max(200), bio: z.string().trim().min(1).max(1000) }),
  z.object({ action: z.literal("request"), mentor: objectId, message: z.string().trim().min(1).max(1000) }),
  z.object({ action: z.enum(["accept", "decline", "end"]), id: objectId }),
]);

async function studentId() {
  const session = await getServerSession(authOptions);
  return session?.user?.role === "student" && session.user.id && mongoose.isValidObjectId(session.user.id) ? session.user.id : null;
}

export async function GET() {
  try {
    const user = await studentId();
    if (!user) return Response.json({ error: "Student sign-in is required." }, { status: 401 });
    await connectToDatabase();
    const [profile, mentors, requests] = await Promise.all([
      MentorProfile.findOne({ user }).lean(),
      MentorProfile.find({ available: true }).populate<{ user: { _id: mongoose.Types.ObjectId; name: string; status: string } | null }>("user", "name status").limit(100).lean(),
      MentorshipRequest.find({ $or: [{ mentor: user }, { mentee: user }] })
        .populate("mentor", "name").populate("mentee", "name").sort({ updatedAt: -1 }).limit(100).lean(),
    ]);
    return Response.json({
      profile,
      mentors: mentors.filter(mentor => mentor.user && mentor.user.status === "active"),
      requests,
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("GET /api/mentorship:", error);
    return Response.json({ error: "Could not load mentorship." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await studentId();
    if (!user) return Response.json({ error: "Student sign-in is required." }, { status: 401 });
    let body: unknown;
    try { body = await request.json(); } catch (error) {
      if (error instanceof SyntaxError) return Response.json({ error: "Invalid JSON." }, { status: 400 });
      throw error;
    }
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "Invalid mentorship details." }, { status: 400 });
    const action = parsed.data;
    await connectToDatabase();
    if (action.action === "profile") {
      await MentorProfile.findOneAndUpdate({ user }, {
        $set: { available: action.available, expertise: action.expertise, bio: action.bio },
      }, { upsert: true, runValidators: true });
    } else if (action.action === "request") {
      if (action.mentor === user) return Response.json({ error: "You cannot mentor yourself." }, { status: 400 });
      const [mentor, account] = await Promise.all([
        MentorProfile.exists({ user: action.mentor, available: true }),
        User.exists({ _id: action.mentor, role: "student", status: "active" }),
      ]);
      if (!mentor || !account) return Response.json({ error: "This mentor is unavailable." }, { status: 409 });
      await MentorshipRequest.create({ mentor: action.mentor, mentee: user, message: action.message });
    } else {
      const filter = action.action === "end"
        ? { _id: action.id, $or: [{ mentor: user }, { mentee: user }], status: "accepted" }
        : { _id: action.id, mentor: user, status: "pending" };
      const status = action.action === "accept" ? "accepted" : action.action === "decline" ? "declined" : "ended";
      const result = await MentorshipRequest.updateOne(filter, { $set: { status } });
      if (!result.matchedCount) return Response.json({ error: "Request not found or action unavailable." }, { status: 409 });
    }
    return Response.json({ success: true });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return Response.json({ error: "You already have a mentorship request with this mentor." }, { status: 409 });
    }
    console.error("POST /api/mentorship:", error);
    return Response.json({ error: "Could not update mentorship." }, { status: 500 });
  }
}
