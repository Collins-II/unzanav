import { getServerSession } from "next-auth/next";
import mongoose from "mongoose";
import { z } from "zod";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import { getActiveEmployer } from "@/lib/employer-auth";
import Notification from "@/lib/database/models/Notification";

const interviewDetails = {
  scheduledAt: z.iso.datetime(),
  location: z.string().trim().min(1).max(500),
  instructions: z.string().trim().max(2000).default(""),
};
const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("schedule"), ...interviewDetails }),
  z.object({ action: z.literal("nextInterview"), ...interviewDetails }),
  z.object({ action: z.literal("outcome"), outcome: z.enum(["passed", "failed"]), feedback: z.string().trim().max(2000).default("") }),
  z.object({ action: z.literal("offer"), letter: z.string().trim().min(1).max(10000) }),
  z.object({ action: z.literal("accept") }),
  z.object({ action: z.literal("decline") }),
  z.object({ action: z.literal("withdraw") }),
]);

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return Response.json({ error: "Invalid application ID." }, { status: 400 });
    let body: unknown;
    try { body = await request.json(); } catch (error) {
      if (error instanceof SyntaxError) return Response.json({ error: "Invalid JSON." }, { status: 400 });
      throw error;
    }
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "Invalid pipeline action or details." }, { status: 400 });
    const action = parsed.data;
    const now = new Date();
    const employerAction = action.action === "schedule" || action.action === "nextInterview" || action.action === "offer" || action.action === "outcome";
    const filter: Record<string, unknown> = { _id: id };
    const update: Record<string, unknown> = {};
    let status: string;

    if (employerAction) {
      const employer = await getActiveEmployer();
      if (!employer) return Response.json({ error: "Employer access is unavailable." }, { status: 403 });
      filter.company = employer.company;
      filter.status = { $in: ["applied", "reviewing", "shortlisted", "interviewing"] };
      update.reviewedBy = employer._id;
      update.reviewedDate = now;
      if (action.action === "schedule" || action.action === "nextInterview") {
        const scheduledAt = new Date(action.scheduledAt);
        if (scheduledAt <= now) return Response.json({ error: "The interview must be in the future." }, { status: 400 });
        if (action.action === "nextInterview") {
          filter.status = "interviewing";
          filter["interview.outcome"] = { $in: ["passed", "failed"] };
        } else {
          filter["interview.outcome"] = { $exists: false };
        }
        update.interview = { scheduledAt, location: action.location, instructions: action.instructions };
        status = "interviewing";
      } else if (action.action === "offer") {
        update.offer = { letter: action.letter, sentAt: now, response: "pending" };
        status = "offered";
      } else {
        filter.status = "interviewing";
        filter["interview.scheduledAt"] = { $exists: true };
        update["interview.outcome"] = action.outcome;
        update["interview.feedback"] = action.feedback;
        status = "interviewing";
      }
    } else {
      const session = await getServerSession(authOptions);
      if (!session?.user?.id || session.user.role !== "student") {
        return Response.json({ error: "Student access is required." }, { status: 403 });
      }
      await connectToDatabase();
      filter.student = session.user.id;
      if (action.action === "withdraw") {
        filter.status = { $in: ["applied", "reviewing", "shortlisted", "interviewing"] };
        status = "withdrawn";
      } else {
        filter.status = "offered";
        filter["offer.response"] = "pending";
        status = action.action === "accept" ? "offer_accepted" : "offer_declined";
        update["offer.response"] = action.action === "accept" ? "accepted" : "declined";
        update["offer.respondedAt"] = now;
      }
    }
    update.status = status;
    update.updatedAt = now;
    const { Application } = await import("@/lib/phase2-models");
    const perform = async (session?: mongoose.ClientSession) => {
      const push: Record<string, unknown> = { timeline: { status, date: now } };
      if (action.action === "nextInterview") {
        const current = await Application.findOne(filter).select("interview").session(session ?? null).lean();
        if (!current?.interview?.scheduledAt) return null;
        push.interviewHistory = current.interview;
      }
      const operation = { $set: update, $push: push };
      let result = await Application.findOneAndUpdate(filter, operation, { new: true, runValidators: true, session }).select("_id status student").lean();
      if (!result && action.action === "withdraw") {
        result = await Application.findOneAndUpdate(
          { ...filter, status: "offered", "offer.response": "pending" },
          { ...operation, $set: { ...update, "offer.response": "withdrawn", "offer.respondedAt": now } },
          { new: true, runValidators: true, session }
        ).select("_id status student").lean();
      }
      if (result && employerAction) {
        await Notification.create([{
          user: result.student, type: "system_alert",
          title: action.action === "schedule" || action.action === "nextInterview" ? "Interview scheduled" : action.action === "outcome" ? "Interview feedback" : "Internship offer",
          message: action.action === "schedule" || action.action === "nextInterview" ? "An interview has been scheduled for your application." : action.action === "outcome" ? "An employer has shared interview feedback." : "An employer has sent you an offer.",
          actionUrl: "/my-applications", actionLabel: "View application",
        }], { session });
      }
      return result;
    };
    const result = employerAction ? await mongoose.connection.transaction(perform) : await perform();
    if (!result) return Response.json({ error: "Application not found or action no longer available." }, { status: 409 });
    return Response.json({ success: true, data: { _id: result._id, status: result.status } });
  } catch (error) {
    console.error("POST /api/applications/[id]/pipeline:", error);
    return Response.json({ error: "Could not update the application." }, { status: 500 });
  }
}
