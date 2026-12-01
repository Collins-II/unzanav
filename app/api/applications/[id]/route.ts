import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { Application } = await import("@/lib/phase2-models");

    const application = await Application.findById(params.id)
      .populate("internship", "title description location remote salary experienceLevel requiredSkills")
      .populate("company", "name logo industry website description")
      .populate("student", "firstName lastName email")
      .lean()
      .exec();

    if (!application) {
      return NextResponse.json({ success: false, error: "Application not found" }, { status: 404 });
    }

    // Check authorization - student can only see their own applications
    if (application.student._id.toString() !== session.user.id && !session.user.isRecruiter) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({
      success: true,
      data: application,
    });
  } catch (error) {
    console.error("GET /api/applications/[id]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch application details" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { Application, Recruiter } = await import("@/lib/phase2-models");

    // Verify recruiter
    const recruiter = await Recruiter.findOne({ email: session.user.email }).exec();
    if (!recruiter) {
      return NextResponse.json(
        { success: false, error: "Only recruiters can update application status" },
        { status: 403 }
      );
    }

    const application = await Application.findById(params.id).exec();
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
    const { status, score, notes } = body;

    const validStatuses = ["applied", "reviewing", "shortlisted", "rejected", "accepted", "withdrawn"];
    if (status && !validStatuses.includes(status)) {
      return NextResponse.json(
        { success: false, error: "Invalid status value" },
        { status: 400 }
      );
    }

    if (status) {
      application.status = status;
      application.reviewedDate = new Date();
      application.reviewedBy = recruiter._id;

      application.timeline.push({
        status,
        date: new Date(),
        note: notes || `Status changed to ${status}`,
      });
    }

    if (score !== undefined && score >= 0 && score <= 100) {
      application.score = score;
    }

    if (notes !== undefined) {
      application.notes = notes;
    }

    application.updatedAt = new Date();
    await application.save();

    // Increment recruiter's review count if first time reviewing
    if (status === "reviewing" && application.timeline.length === 2) {
      recruiter.applicationsReviewed = (recruiter.applicationsReviewed || 0) + 1;
      await recruiter.save();
    }

    return NextResponse.json({
      success: true,
      data: application,
      message: "Application status updated successfully",
    });
  } catch (error) {
    console.error("PATCH /api/applications/[id]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update application status" },
      { status: 500 }
    );
  }
}
