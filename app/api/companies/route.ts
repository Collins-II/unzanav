import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/database";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();
    const { Company } = await import("@/lib/phase2-models");

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, Math.min(50, parseInt(searchParams.get("limit") || "10", 10)));
    const skip = (page - 1) * limit;
    const search = searchParams.get("search");
    const industry = searchParams.get("industry");
    const verified = searchParams.get("verified");
    const sort = searchParams.get("sort") || "-createdAt";

    const filter: Record<string, any> = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { industry: { $regex: search, $options: "i" } },
      ];
    }

    if (industry) {
      filter.industry = { $regex: industry, $options: "i" };
    }

    if (verified === "true") {
      filter.verified = true;
    }

    const [companies, total] = await Promise.all([
      Company.find(filter)
        .select("name logo industry location verified averageRating reviewsCount internshipsPosted followersCount")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      Company.countDocuments(filter),
    ]);

    return NextResponse.json({
      success: true,
      data: companies,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("GET /api/companies:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch companies" },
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
    const { Company, Recruiter } = await import("@/lib/phase2-models");

    const body = await req.json();
    const { name, email, industry, location, description, website, logo, phone } = body;

    // Validation
    if (!name || !email || !industry || !location) {
      return NextResponse.json(
        { success: false, error: "Name, email, industry, and location are required" },
        { status: 400 }
      );
    }

    // Check if company already exists
    const existingCompany = await Company.findOne({ email }).exec();
    if (existingCompany) {
      return NextResponse.json(
        { success: false, error: "A company with this email already exists" },
        { status: 400 }
      );
    }

    // Create company
    const company = new Company({
      name,
      email,
      industry,
      location,
      description: description || null,
      website: website || null,
      logo: logo || null,
      phone: phone || null,
      verified: false,
      internshipsPosted: 0,
      averageRating: 0,
      reviewsCount: 0,
      followersCount: 0,
    });

    await company.save();

    // Create recruiter record
    const recruiter = new Recruiter({
      name: session.user.name || "Company Recruiter",
      email: session.user.email,
      company: company._id,
      role: "admin",
      verified: false,
    });

    await recruiter.save();

    return NextResponse.json(
      {
        success: true,
        data: company,
        message: "Company created successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/companies:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create company" },
      { status: 500 }
    );
  }
}
