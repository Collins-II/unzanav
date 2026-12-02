import { getServerSession } from "next-auth/next";
import mongoose from "mongoose";
import { z } from "zod";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import AlumniProfile from "@/lib/database/models/AlumniProfile";
import Referral from "@/lib/database/models/AlumniReferral";
import { Application, Company } from "@/lib/phase2-models";

const id = z.string().regex(/^[a-f\d]{24}$/i);
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("request"), applicationId: id, alumniId: id }),
  z.object({ action: z.literal("share"), id, recommendation: z.string().trim().min(1).max(3000) }),
  z.object({ action: z.literal("decline"), id }),
  z.object({ action: z.literal("revoke"), id }),
]);

async function activeStudent() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "student" || !mongoose.isValidObjectId(session.user.id)) return null;
  await connectToDatabase();
  return User.findOne({ _id: session.user.id, role: "student", status: "active" }).select("alumniVerified").lean();
}

export async function GET() {
  try {
    const user = await activeStudent();
    if (!user) return Response.json({ error: "Active student sign-in is required." }, { status: 401 });
    const referrals = await Referral.find({ $or: [{ student: user._id }, { alumni: user._id }] })
      .populate("student", "name").populate("alumni", "name")
      .populate({ path: "application", select: "status internship", populate: { path: "internship", select: "title" } })
      .sort({ createdAt: -1 }).limit(100).lean();
    return Response.json({ referrals, userId: user._id, verified: user.alumniVerified === true }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("GET /api/alumni/referrals:", error);
    return Response.json({ error: "Could not load referrals." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await activeStudent();
    if (!user) return Response.json({ error: "Active student sign-in is required." }, { status: 401 });
    let body: unknown;
    try { body = await request.json(); } catch (error) {
      if (error instanceof SyntaxError) return Response.json({ error: "Invalid JSON." }, { status: 400 });
      throw error;
    }
    const parsed = schema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "Invalid referral details." }, { status: 400 });
    const action = parsed.data;
    if (action.action === "request") {
      if (String(user._id) === action.alumniId) return Response.json({ error: "You cannot refer yourself." }, { status: 400 });
      const [application, profile, alumni] = await Promise.all([
        Application.findOne({ _id: action.applicationId, student: user._id, status: { $in: ["applied", "reviewing", "shortlisted", "interviewing"] } }).select("company").lean(),
        AlumniProfile.exists({ user: action.alumniId, visible: true, acceptsReferrals: true }),
        User.exists({ _id: action.alumniId, role: "student", status: "active", alumniVerified: true }),
      ]);
      if (!application || !profile || !alumni || !await Company.exists({ _id: application.company, verified: true })) {
        return Response.json({ error: "Application or alumnus is unavailable for referrals." }, { status: 409 });
      }
      await Referral.create({ application: action.applicationId, student: user._id, alumni: action.alumniId });
    } else {
      const filter: Record<string, unknown> = { _id: action.id };
      const update: Record<string, unknown> = {};
      if (action.action === "revoke") {
        filter.$or = [{ student: user._id }, { alumni: user._id }];
        filter.status = { $in: ["pending", "shared"] };
        update.status = "revoked";
        update.recommendation = "";
      } else {
        if (!user.alumniVerified) return Response.json({ error: "Verified alumni status is required." }, { status: 403 });
        filter.alumni = user._id;
        filter.status = "pending";
        update.status = action.action === "share" ? "shared" : "declined";
        if (action.action === "share") {
          const referral = await Referral.findOne(filter).select("application").lean();
          const application = referral && await Application.findOne({ _id: referral.application, status: { $in: ["applied", "reviewing", "shortlisted", "interviewing"] } }).select("company").lean();
          if (!application || !await Company.exists({ _id: application.company, verified: true })) {
            return Response.json({ error: "Application is no longer available for referrals." }, { status: 409 });
          }
          update.recommendation = action.recommendation;
        }
      }
      const result = await Referral.updateOne(filter, { $set: update });
      if (!result.matchedCount) return Response.json({ error: "Referral not found or no longer available." }, { status: 409 });
    }
    return Response.json({ success: true });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return Response.json({ error: "A referral has already been requested from this alumnus for this application." }, { status: 409 });
    }
    console.error("POST /api/alumni/referrals:", error);
    return Response.json({ error: "Could not update referral." }, { status: 500 });
  }
}
