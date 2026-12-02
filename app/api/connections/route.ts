import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { z } from "zod";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import { Connection, StudentProfessionalProfile } from "@/lib/phase1-models";

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("request"), to: z.string().trim().min(1).max(64), message: z.string().trim().max(500).default("") }),
  z.object({ action: z.enum(["accept", "decline", "cancel", "remove"]), id: z.string().regex(/^[a-f\d]{24}$/i) }),
]);

async function activeStudent() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "student" || !session.user.id || !session.user.studentId) return null;
  await connectToDatabase();
  return await User.exists({ _id: session.user.id, studentId: session.user.studentId, role: "student", status: "active" })
    ? session.user.studentId : null;
}

export async function GET(request: Request) {
  try {
    const user = await activeStudent();
    if (!user) return Response.json({ error: "Active student sign-in is required." }, { status: 401 });
    const other = new URL(request.url).searchParams.get("with");
    const filter = other
      ? { $or: [{ from: user, to: other }, { from: other, to: user }] }
      : { $or: [{ from: user }, { to: user }] };
    const connections = await Connection.find(filter).sort({ updatedAt: -1 }).limit(100).lean();
    return Response.json({ connections, studentId: user }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("GET /api/connections:", error);
    return Response.json({ error: "Could not load connections." }, { status: 500 });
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
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "Invalid connection action." }, { status: 400 });
    const action = parsed.data;
    await Connection.init();
    if (action.action === "request") {
      if (action.to === user) return Response.json({ error: "You cannot connect with yourself." }, { status: 400 });
      const [ownProfile, target, targetUser, existing] = await Promise.all([
        StudentProfessionalProfile.exists({ studentId: user }),
        StudentProfessionalProfile.exists({ studentId: action.to, "professionalProfile.visibility": "public" }),
        User.exists({ studentId: action.to, role: "student", status: "active" }),
        Connection.exists({ $or: [{ from: user, to: action.to }, { from: action.to, to: user }] }),
      ]);
      if (!ownProfile || !target || !targetUser) return Response.json({ error: "A saved profile and an available public student profile are required." }, { status: 409 });
      if (existing) return Response.json({ error: "A connection already exists." }, { status: 409 });
      await Connection.create({ from: user, to: action.to, pairKey: JSON.stringify([user, action.to].sort()), status: "pending", message: action.message });
    } else {
      const filter: Record<string, unknown> = { _id: action.id };
      if (action.action === "accept" || action.action === "decline") Object.assign(filter, { to: user, status: "pending" });
      else if (action.action === "cancel") Object.assign(filter, { from: user, status: "pending" });
      else Object.assign(filter, { $or: [{ from: user }, { to: user }], status: "connected" });
      const changed = await mongoose.connection.transaction(async session => {
        const connection = action.action === "accept"
          ? await Connection.findOneAndUpdate(filter, { $set: { status: "connected", connectedAt: new Date() } }, { new: true, session }).lean()
          : await Connection.findOneAndDelete(filter, { session }).lean();
        if (!connection) return false;
        if (action.action === "accept") {
          await StudentProfessionalProfile.updateMany(
            { studentId: { $in: [connection.from, connection.to] } },
            { $inc: { "statistics.connectionsCount": 1 }, $addToSet: { awards: "first_connection" } }, { session }
          );
        } else if (action.action === "remove") {
          await StudentProfessionalProfile.updateMany({ studentId: { $in: [connection.from, connection.to] }, "statistics.connectionsCount": { $gt: 0 } }, { $inc: { "statistics.connectionsCount": -1 } }, { session });
        }
        return true;
      });
      if (!changed) return Response.json({ error: "Connection not found or action unavailable." }, { status: 409 });
    }
    return Response.json({ success: true });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) return Response.json({ error: "A connection already exists." }, { status: 409 });
    console.error("POST /api/connections:", error);
    return Response.json({ error: "Could not update connection." }, { status: 500 });
  }
}
