import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await connectToDatabase();
    const { Internship } = await import("@/lib/phase2-models");

    const internship = await Internship.findById(id)
      .populate("company", "name logo industry website")
      .lean()
      .exec();

    if (!internship) {
      return NextResponse.json({ success: false, error: "Internship not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: internship,
    });
  } catch (error) {
    console.error("GET /api/internships/[id]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch internship details" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { Internship, Recruiter } = await import("@/lib/phase2-models");

    const recruiter = await Recruiter.findOne({ email: session.user.email }).exec();
    if (!recruiter) {
      return NextResponse.json(
        { success: false, error: "Only recruiters can update internships" },
        { status: 403 }
      );
    }

    const internship = await Internship.findById(id).exec();
    if (!internship) {
      return NextResponse.json({ success: false, error: "Internship not found" }, { status: 404 });
    }

    if (internship.company.toString() !== recruiter.company.toString()) {
      return NextResponse.json(
        { success: false, error: "You can only update your company's internships" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const allowedFields = [
      "title",
      "description",
      "location",
      "remote",
      "duration",
      "salary",
      "salaryType",
      "requiredSkills",
      "preferredSkills",
      "industry",
      "experienceLevel",
      "applicationDeadline",
      "startDate",
      "numberOfPositions",
      "status",
    ];

    Object.keys(body).forEach((key) => {
      if (allowedFields.includes(key)) {
        internship[key] = body[key];
      }
    });

    internship.updatedAt = new Date();
    await internship.save();

    return NextResponse.json({
      success: true,
      data: internship,
      message: "Internship updated successfully",
    });
  } catch (error) {
    console.error("PUT /api/internships/[id]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update internship" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { Internship, Recruiter, Application } = await import("@/lib/phase2-models");

    const recruiter = await Recruiter.findOne({ email: session.user.email }).exec();
    if (!recruiter) {
      return NextResponse.json(
        { success: false, error: "Only recruiters can delete internships" },
        { status: 403 }
      );
    }

    const internship = await Internship.findById(params.id).exec();
    if (!internship) {
      return NextResponse.json({ success: false, error: "Internship not found" }, { status: 404 });
    }

    if (internship.company.toString() !== recruiter.company.toString()) {
      return NextResponse.json(
        { success: false, error: "You can only delete your company's internships" },
        { status: 403 }
      );
    }

    internship.status = "closed";
    internship.updatedAt = new Date();
    await internship.save();

    // Also mark related applications as rejected if not already reviewed
    await Application.updateMany(
      { internship: params.id, status: "applied" },
      { status: "rejected", rejectionReason: "Internship listing has been closed" }
    );

    return NextResponse.json({
      success: true,
      message: "Internship listing closed successfully",
    });
  } catch (error) {
    console.error("DELETE /api/internships/[id]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to close internship listing" },
      { status: 500 }
    );
  }
}
