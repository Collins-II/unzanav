import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await connectToDatabase();
    const { CompanyReview } = await import("@/lib/phase2-models");

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, Math.min(50, parseInt(searchParams.get("limit") || "10", 10)));
    const skip = (page - 1) * limit;
    const sort = searchParams.get("sort") || "-createdAt";

    const filter = { company: params.id, verified: true };

    const [reviews, total] = await Promise.all([
      CompanyReview.find(filter)
        .select("rating title review aspect helpful unhelpful createdAt anonymous")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      CompanyReview.countDocuments(filter),
    ]);

    return NextResponse.json({
      success: true,
      data: reviews,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("GET /api/companies/[id]/reviews:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch company reviews" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { Company, CompanyReview, Application } = await import("@/lib/phase2-models");

    // Verify company exists
    const company = await Company.findById(params.id).exec();
    if (!company) {
      return NextResponse.json({ success: false, error: "Company not found" }, { status: 404 });
    }

    // Check if student has actually interned at the company
    const application = await Application.findOne({
      company: params.id,
      student: session.user.id,
      status: "accepted",
    }).exec();

    const body = await req.json();
    const { rating, title, review, aspect, anonymous } = body;

    if (!rating || rating < 1 || rating > 5) {
      return NextResponse.json(
        { success: false, error: "Rating must be between 1 and 5" },
        { status: 400 }
      );
    }

    if (!review || review.length === 0 || review.length > 1000) {
      return NextResponse.json(
        { success: false, error: "Review must be between 1 and 1000 characters" },
        { status: 400 }
      );
    }

    // Check for duplicate review
    const existingReview = await CompanyReview.findOne({
      company: params.id,
      student: session.user.id,
    }).exec();

    if (existingReview) {
      return NextResponse.json(
        { success: false, error: "You have already reviewed this company" },
        { status: 400 }
      );
    }

    // Create review
    const companyReview = new CompanyReview({
      company: params.id,
      student: session.user.id,
      rating,
      title: title || null,
      review,
      aspect: aspect || {},
      anonymous: anonymous || false,
      verified: !!application, // Mark as verified only if student actually interned
    });

    await companyReview.save();

    // Update company rating
    const reviews = await CompanyReview.find({ company: params.id, verified: true }).exec();
    if (reviews.length > 0) {
      const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
      company.averageRating = parseFloat((totalRating / reviews.length).toFixed(2));
      company.reviewsCount = reviews.length;
      await company.save();
    }

    return NextResponse.json(
      {
        success: true,
        data: companyReview,
        message: "Review submitted successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/companies/[id]/reviews:", error);
    return NextResponse.json(
      { success: false, error: "Failed to submit review" },
      { status: 500 }
    );
  }
}
