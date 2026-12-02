import { getServerSession } from "next-auth/next";
import mongoose from "mongoose";
import { z } from "zod";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import { confirmedReviewStages } from "@/lib/company-reviews";

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(100).default(""),
  review: z.string().trim().min(1).max(1000),
});

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return Response.json({ error: "Invalid company." }, { status: 400 });
    const query = new URL(request.url).searchParams;
    const page = Number(query.get("page") || 1);
    const limit = Number(query.get("limit") || 10);
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
      return Response.json({ error: "Invalid pagination." }, { status: 400 });
    }
    await connectToDatabase();
    const { CompanyReview } = await import("@/lib/phase2-models");
    const [result] = await CompanyReview.aggregate<{
      reviews: Array<{ rating: number; title: string; review: string; createdAt: Date }>;
      count: Array<{ total: number }>;
    }>([
      { $match: { company: new mongoose.Types.ObjectId(id), verified: true, completionApplication: { $type: "objectId" } } },
      ...confirmedReviewStages,
      { $facet: {
        reviews: [
          { $sort: { createdAt: -1, _id: -1 } },
          { $skip: (page - 1) * limit }, { $limit: limit },
          { $project: { rating: 1, title: 1, review: 1, createdAt: 1 } },
        ],
        count: [{ $count: "total" }],
      } },
    ]);
    const reviews = result.reviews;
    const total = result.count[0]?.total ?? 0;
    return Response.json({ success: true, data: reviews, pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
  } catch (error) {
    console.error("GET /api/companies/[id]/reviews:", error);
    return Response.json({ error: "Failed to fetch company reviews." }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return Response.json({ error: "Invalid company." }, { status: 400 });
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== "student" || !mongoose.isValidObjectId(session.user.id)) {
      return Response.json({ error: "Student sign-in required." }, { status: 401 });
    }
    let body: unknown;
    try { body = await request.json(); } catch (error) {
      if (error instanceof SyntaxError) return Response.json({ error: "Invalid JSON." }, { status: 400 });
      throw error;
    }
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "Provide a rating from 1 to 5 and a review of up to 1000 characters." }, { status: 400 });
    await connectToDatabase();
    const { Company, CompanyReview, Application } = await import("@/lib/phase2-models");
    if (!await User.exists({ _id: session.user.id, role: "student", status: "active" })) {
      return Response.json({ error: "Active student account required." }, { status: 403 });
    }
    if (!await Company.exists({ _id: id })) return Response.json({ error: "Company not found." }, { status: 404 });
    const application = await Application.findOne({
      company: id, student: session.user.id,
      completionVerifiedAt: { $type: "date" }, completionVerifiedBy: { $type: "objectId" },
    }).select("_id internship").lean();
    if (!application) return Response.json({ error: "An administrator must confirm your completed internship before you can review this company." }, { status: 403 });
    await CompanyReview.init();
    await CompanyReview.create({
      company: id, student: session.user.id, internship: application.internship,
      completionApplication: application._id, reviewKey: `${id.toLowerCase()}:${session.user.id.toLowerCase()}`,
      ...parsed.data, anonymous: true, verified: true,
    });
    return Response.json({ success: true, message: "Review published." }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return Response.json({ error: "You have already reviewed this company." }, { status: 409 });
    }
    console.error("POST /api/companies/[id]/reviews:", error);
    return Response.json({ error: "Failed to submit review." }, { status: 500 });
  }
}
