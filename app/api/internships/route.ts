import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = Math.min(parseInt(searchParams.get("limit") || "20", 10), 100);
    const skip = (page - 1) * limit;

    // Filters
    const search = searchParams.get("search");
    const industry = searchParams.get("industry");
    const experienceLevel = searchParams.get("experienceLevel");
    const remote = searchParams.get("remote") === "true";
    const minSalary = searchParams.get("minSalary") ? parseInt(searchParams.get("minSalary")!, 10) : null;

    const { Internship } = await import("@/lib/phase2-models");

    const query: any = { status: "active" };

    if (search) {
      query.$text = { $search: search };
    }
    if (industry) {
      query.industry = industry;
    }
    if (experienceLevel) {
      query.experienceLevel = experienceLevel;
    }
    if (remote) {
      query.remote = true;
    }
    if (minSalary) {
      query.salary = { $gte: minSalary };
    }

    const total = await Internship.countDocuments(query);
    const internships = await Internship.find(query)
      .populate("company", "name logo industry")
      .sort({ postedDate: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return NextResponse.json({
      success: true,
      data: internships,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching internships:", error);
    return NextResponse.json({ success: false, error: "Failed to fetch internships" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate recruiter authorization
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { Internship, Company } = await import("@/lib/phase2-models");

    // Verify company exists and recruiter belongs to it
    const company = await Company.findById(body.company);
    if (!company || !company.verified) {
      return NextResponse.json({ success: false, error: "Invalid or unverified company" }, { status: 400 });
    }

    const internship = new Internship({
      title: body.title,
      description: body.description,
      company: body.company,
      location: body.location,
      remote: body.remote || false,
      duration: body.duration,
      salary: body.salary,
      salaryType: body.salaryType,
      requiredSkills: body.requiredSkills || [],
      preferredSkills: body.preferredSkills || [],
      industry: body.industry,
      experienceLevel: body.experienceLevel || "fresher",
      applicationDeadline: body.applicationDeadline,
      startDate: body.startDate,
      numberOfPositions: body.numberOfPositions || 1,
    });

    await internship.save();
    await Company.findByIdAndUpdate(body.company, { $inc: { internshipsPosted: 1 } });

    return NextResponse.json({ success: true, data: internship }, { status: 201 });
  } catch (error) {
    console.error("Error creating internship:", error);
    return NextResponse.json({ success: false, error: "Failed to create internship" }, { status: 500 });
  }
}
