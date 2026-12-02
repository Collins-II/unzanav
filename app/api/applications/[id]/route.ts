import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import "@/lib/database/models/User";
import { getActiveEmployer } from "@/lib/employer-auth";
import { z } from "zod";

const reviewSchema = z.object({
  status: z.enum(["applied", "reviewing", "shortlisted", "rejected", "accepted"]).optional(),
  score: z.number().min(0).max(100).optional(),
  notes: z.string().max(5000).optional(),
}).refine(value => value.status !== undefined || value.score !== undefined || value.notes !== undefined);

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { Application } = await import("@/lib/phase2-models");

    const application = await Application.findById(id)
      .populate("internship", "title description location remote salary experienceLevel requiredSkills")
      .populate("company", "name logo industry website description")
      .populate("student", "name studentId")
      .lean()
      .exec();

    if (!application) {
      return NextResponse.json({ success: false, error: "Application not found" }, { status: 404 });
    }

    if (!application.student || application.student._id.toString() !== session.user.id) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({
      success: true,
      data: {
        ...application,
        notes: undefined,
        timeline: (application.timeline ?? []).map(({ status, date }) => ({ status, date })),
      },
    });
  } catch (error) {
    console.error("GET /api/applications/[id]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch application details" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const recruiter = await getActiveEmployer();
    if (!recruiter) {
      return NextResponse.json(
        { success: false, error: "Only recruiters can update application status" },
        { status: 403 }
      );
    }
    const { Application } = await import("@/lib/phase2-models");

    const application = await Application.findById(id).exec();
    if (!application) {
      return NextResponse.json({ success: false, error: "Application not found" }, { status: 404 });
    }

    // Verify recruiter's company matches application's company
    if (application.company.toString() !== recruiter.company.toString()) {
      return NextResponse.json(
        { success: false, error: "You can only manage applications for your company" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ success: false, error: "Invalid review details" }, { status: 400 });
    const { status, score, notes } = parsed.data;
    if (status && ["withdrawn", "offered", "offer_accepted", "offer_declined"].includes(application.status)) {
      return NextResponse.json({ success: false, error: "This application cannot be changed through review" }, { status: 409 });
    }

    const now = new Date();
    const fields: Record<string, unknown> = { updatedAt: now };
    if (status) Object.assign(fields, { status, reviewedDate: now, reviewedBy: recruiter._id });
    if (score !== undefined) fields.score = score;
    if (notes !== undefined) fields.notes = notes;
    const updated = await Application.findOneAndUpdate(
      { _id: id, company: recruiter.company, status: application.status },
      {
        $set: fields,
        ...(status ? { $push: { timeline: { status, date: now, note: notes || `Status changed to ${status}` } } } : {}),
      },
      { new: true, runValidators: true }
    ).lean();
    if (!updated) return NextResponse.json({ success: false, error: "Application changed. Refresh and try again." }, { status: 409 });

    return NextResponse.json({
      success: true,
      data: { _id: updated._id, status: updated.status },
      message: "Application status updated successfully",
    });
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ success: false, error: "Invalid JSON" }, { status: 400 });
    console.error("PATCH /api/applications/[id]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update application status" },
      { status: 500 }
    );
  }
}
