import mongoose from "mongoose";
import { z } from "zod";
import { getActiveEmployer } from "@/lib/employer-auth";
import { internshipDraftSchema } from "@/lib/internship-draft";

const editSchema = internshipDraftSchema.omit({ blindReview: true }).extend({ action: z.literal("edit") });
const actionSchema = z.discriminatedUnion("action", [editSchema, z.object({ action: z.literal("close") })]);

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const employer = await getActiveEmployer();
    if (!employer) return Response.json({ error: "Employer access is unavailable." }, { status: 403 });
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return Response.json({ error: "Invalid internship ID." }, { status: 400 });
    let body: unknown;
    try { body = await request.json(); } catch (error) {
      if (error instanceof SyntaxError) return Response.json({ error: "Invalid JSON." }, { status: 400 });
      throw error;
    }
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "Check the internship details." }, { status: 400 });
    const { Internship } = await import("@/lib/phase2-models");
    const action = parsed.data;
    let update: Record<string, unknown> = { status: "closed" };
    if (action.action === "edit") {
      const deadline = new Date(action.applicationDeadline);
      const start = new Date(action.startDate);
      if (deadline.getTime() <= Date.now() || start < deadline) return Response.json({ error: "The deadline must be in the future and no later than the start date." }, { status: 400 });
      const { action: unused, ...fields } = action;
      void unused;
      update = { ...fields, applicationDeadline: deadline, startDate: start, status: "pending_review", reviewReason: "" };
    }
    const result = await Internship.updateOne(
      { _id: id, company: employer.company, status: { $in: ["active", "pending_review", "rejected"] } },
      { $set: update, $inc: { reviewRevision: 1 } }, { runValidators: true }
    );
    if (!result.matchedCount) return Response.json({ error: "Internship not found or no longer editable." }, { status: 409 });
    return Response.json({ success: true });
  } catch (error) {
    console.error("PATCH /api/employer/internships/[id]:", error);
    return Response.json({ error: "Could not update the internship." }, { status: 500 });
  }
}
