import { NextRequest, NextResponse } from "next/server";
import { getActiveEmployer } from "@/lib/employer-auth";
import { connectToDatabase } from "@/lib/database";
import { confirmedReviewStages, confirmedReviewSummaries } from "@/lib/company-reviews";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await connectToDatabase();
    const { Company, CompanyReview } = await import("@/lib/phase2-models");

    const company = await Company.findById(id)
      .select(
        "name email logo banner description industry website size location foundedYear verified internshipsPosted averageRating reviewsCount followersCount socialLinks"
      )
      .lean()
      .exec();

    if (!company) {
      return NextResponse.json({ success: false, error: "Company not found" }, { status: 404 });
    }

    // Get recent reviews
    const reviews = await CompanyReview.aggregate([
      { $match: { company: company._id, verified: true, completionApplication: { $type: "objectId" } } },
      ...confirmedReviewStages,
      { $sort: { createdAt: -1, _id: -1 } },
      { $limit: 5 },
      { $project: { rating: 1, title: 1, review: 1, aspect: 1, createdAt: 1, anonymous: 1 } },
    ]);
    const summaries = await confirmedReviewSummaries([company._id]);

    return NextResponse.json({
      success: true,
      data: {
        ...company,
        ...(summaries.get(String(company._id)) ?? { averageRating: 0, reviewsCount: 0 }),
        recentReviews: reviews,
      },
    });
  } catch (error) {
    console.error("GET /api/companies/[id]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch company profile" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const recruiter = await getActiveEmployer();
    if (!recruiter) {
      return NextResponse.json(
        { success: false, error: "Only recruiters can update company details" },
        { status: 403 }
      );
    }
    const { Company } = await import("@/lib/phase2-models");

    const company = await Company.findById(id).exec();
    if (!company) {
      return NextResponse.json({ success: false, error: "Company not found" }, { status: 404 });
    }

    if (company._id.toString() !== recruiter.company.toString()) {
      return NextResponse.json(
        { success: false, error: "You can only update your own company details" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const allowedFields = [
      "description",
      "website",
      "logo",
      "banner",
      "phone",
      "size",
      "foundedYear",
      "socialLinks",
    ];

    Object.keys(body).forEach((key: string) => {
      if (allowedFields.includes(key)) {
        if (key === "socialLinks") {
          company.socialLinks = { ...company.socialLinks, ...body[key] };
        } else {
          (company as any)[key] = body[key];
        }
      }
    });

    company.updatedAt = new Date();
    await company.save();

    return NextResponse.json({
      success: true,
      data: company,
      message: "Company details updated successfully",
    });
  } catch (error) {
    console.error("PUT /api/companies/[id]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update company details" },
      { status: 500 }
    );
  }
}
