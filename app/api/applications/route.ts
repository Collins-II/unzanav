import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { Application } = await import("@/lib/phase2-models");

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, Math.min(50, parseInt(searchParams.get("limit") || "10", 10)));
    const skip = (page - 1) * limit;
    const status = searchParams.get("status");
    const sort = searchParams.get("sort") || "-appliedDate";

    const filter: Record<string, any> = { student: session.user.id };
    if (status && ["applied", "reviewing", "shortlisted", "rejected", "accepted", "withdrawn"].includes(status)) {
      filter.status = status;
    }

    const [applications, total] = await Promise.all([
      Application.find(filter)
        .populate("internship", "title description location remote salary experienceLevel")
        .populate("company", "name logo industry")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      Application.countDocuments(filter),
    ]);

    return NextResponse.json({
      success: true,
      data: applications,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("GET /api/applications:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch applications" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { Application, Internship } = await import("@/lib/phase2-models");
    const { StudentProfessionalProfile } = await import("@/lib/phase1-models");

    const body = await req.json();
    const { internshipId, resume, coverLetter } = body;

    if (!internshipId) {
      return NextResponse.json(
        { success: false, error: "Internship ID is required" },
        { status: 400 }
      );
    }

    // Check if internship exists
    const internship = await Internship.findById(internshipId).exec();
    if (!internship) {
      return NextResponse.json({ success: false, error: "Internship not found" }, { status: 404 });
    }

    if (internship.status !== "active") {
      return NextResponse.json(
        { success: false, error: "This internship is no longer accepting applications" },
        { status: 400 }
      );
    }

    // Check if application already exists
    const existingApp = await Application.findOne({
      internship: internshipId,
      student: session.user.id,
    }).exec();

    if (existingApp) {
      return NextResponse.json(
        { success: false, error: "You have already applied for this internship" },
        { status: 400 }
      );
    }

    // Create new application
    const application = new Application({
      internship: internshipId,
      student: session.user.id,
      company: internship.company,
      resume: resume || null,
      coverLetter: coverLetter || null,
      status: "applied",
      appliedDate: new Date(),
      timeline: [
        {
          status: "applied",
          date: new Date(),
          note: "Application submitted",
        },
      ],
    });

    await application.save();

    // Increment application count on internship
    internship.applicationsCount = (internship.applicationsCount || 0) + 1;
    await internship.save();

    return NextResponse.json(
      {
        success: true,
        data: application,
        message: "Application submitted successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/applications:", error);
    return NextResponse.json(
      { success: false, error: "Failed to submit application" },
      { status: 500 }
    );
  }
}
