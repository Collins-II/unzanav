import { getServerSession } from "next-auth/next";
import mongoose from "mongoose";
import { z } from "zod";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import DemographicConsent from "@/lib/database/models/DemographicConsent";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("consent"), ageBand: z.enum(["under-18", "18-24", "25-34", "35+"]) }),
  z.object({ action: z.literal("withdraw") }),
]);

async function activeStudent() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "student" || !mongoose.isValidObjectId(session.user.id)) return null;
  await connectToDatabase();
  return User.exists({ _id: session.user.id, role: "student", status: "active" });
}

export async function GET() {
  try {
    const user = await activeStudent();
    if (!user) return Response.json({ error: "Active student sign-in is required." }, { status: 401 });
    const consent = await DemographicConsent.findOne({ user: user._id, expiresAt: { $gt: new Date() } }).select("ageBand expiresAt").lean();
    return Response.json({ consent }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("GET /api/demographic-consent:", error);
    return Response.json({ error: "Could not load analytics consent." }, { status: 500 });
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
    if (!parsed.success) return Response.json({ error: "Invalid consent selection." }, { status: 400 });
    if (parsed.data.action === "withdraw") {
      await DemographicConsent.deleteOne({ user: user._id });
    } else {
      await DemographicConsent.findOneAndUpdate(
        { user: user._id },
        { $set: { ageBand: parsed.data.ageBand, expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) } },
        { upsert: true, runValidators: true }
      );
    }
    return Response.json({ success: true }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("POST /api/demographic-consent:", error);
    return Response.json({ error: "Could not update analytics consent." }, { status: 500 });
  }
}
