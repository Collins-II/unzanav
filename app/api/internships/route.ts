import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/database";
import { POST as createEmployerInternship } from "@/app/api/employer/internships/route";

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

    const { Company, Internship } = await import("@/lib/phase2-models");
    await connectToDatabase();

    const companies = await Company.find({ verified: true }).select("_id").lean();
    const query: any = { status: "active", company: { $in: companies.map(company => company._id) } };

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
  return createEmployerInternship(request);
}
