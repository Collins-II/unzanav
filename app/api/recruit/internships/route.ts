import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { Internship, Recruiter } = await import("@/lib/phase2-models");

    // Get recruiter's company
    const recruiter = await Recruiter.findOne({ email: session.user.email }).exec();
    if (!recruiter) {
      return NextResponse.json(
        { success: false, error: "Only recruiters can access this endpoint" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, Math.min(50, parseInt(searchParams.get("limit") || "10", 10)));
    const skip = (page - 1) * limit;
    const status = searchParams.get("status");
    const sort = searchParams.get("sort") || "-postedDate";

    const filter: Record<string, any> = { company: recruiter.company };

    if (status && ["active", "closed", "filled"].includes(status)) {
      filter.status = status;
    }

    const [internships, total] = await Promise.all([
      Internship.find(filter)
        .select("title location remote salary experienceLevel status applicationsCount postedDate")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      Internship.countDocuments(filter),
    ]);

    return NextResponse.json({
      success: true,
      data: internships,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("GET /api/recruit/internships:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch internships" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { Internship, Recruiter, Company } = await import("@/lib/phase2-models");

    // Get recruiter
    const recruiter = await Recruiter.findOne({ email: session.user.email }).exec();
    if (!recruiter) {
      return NextResponse.json(
        { success: false, error: "Only recruiters can create internships" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      title,
      description,
      location,
      remote,
      duration,
      salary,
      salaryType,
      requiredSkills,
      preferredSkills,
      industry,
      experienceLevel,
      applicationDeadline,
      startDate,
      numberOfPositions,
    } = body;

    // Validation
    if (!title || !description || !location || !duration || !industry || !applicationDeadline || !startDate) {
      return NextResponse.json(
        { success: false, error: "Missing required fields" },
        { status: 400 }
      );
    }

    if (!["3 months", "6 months", "9 months", "12 months"].includes(duration)) {
      return NextResponse.json(
        { success: false, error: "Invalid duration value" },
        { status: 400 }
      );
    }

    // Create internship
    const internship = new Internship({
      title,
      description,
      company: recruiter.company,
      location,
      remote: remote || false,
      duration,
      salary: salary || null,
      salaryType: salaryType || "stipend",
      requiredSkills: requiredSkills || [],
      preferredSkills: preferredSkills || [],
      industry,
      experienceLevel: experienceLevel || "fresher",
      applicationDeadline: new Date(applicationDeadline),
      startDate: new Date(startDate),
      numberOfPositions: numberOfPositions || 1,
      status: "active",
      applicationsCount: 0,
      postedDate: new Date(),
    });

    await internship.save();

    // Update company internships count
    const company = await Company.findById(recruiter.company).exec();
    if (company) {
      company.internshipsPosted = (company.internshipsPosted || 0) + 1;
      await company.save();
    }

    return NextResponse.json(
      {
        success: true,
        data: internship,
        message: "Internship created successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/recruit/internships:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create internship" },
      { status: 500 }
    );
  }
}
