import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/database";
import { confirmedReviewSummaries } from "@/lib/company-reviews";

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
    if (!["-createdAt", "createdAt", "name", "-name"].includes(sort)) {
      return NextResponse.json({ success: false, error: "Unsupported company sort." }, { status: 400 });
    }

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

    const summaries = await confirmedReviewSummaries(companies.map(company => company._id));
    return NextResponse.json({
      success: true,
      data: companies.map(company => ({
        ...company,
        ...(summaries.get(String(company._id)) ?? { averageRating: 0, reviewsCount: 0 }),
      })),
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

export async function POST() {
  return NextResponse.json({ success: false, error: "Companies are managed by campus administrators." }, { status: 403 });
}
