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
    const { Recommendation, Internship } = await import("@/lib/phase2-models");

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, Math.min(50, parseInt(searchParams.get("limit") || "10", 10)));
    const skip = (page - 1) * limit;
    const sort = searchParams.get("sort") || "-score";

    // Get active recommendations for student
    const filter = {
      type: "student_to_job",
      student: session.user.id,
      dismissed: false,
      expiresAt: { $gt: new Date() },
    };

    const [recommendations, total] = await Promise.all([
      Recommendation.find(filter)
        .populate(
          "internship",
          "title description location remote salary experienceLevel requiredSkills industry"
        )
        .populate("internship.company", "name logo")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      Recommendation.countDocuments(filter),
    ]);

    return NextResponse.json({
      success: true,
      data: recommendations,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("GET /api/recommendations/internships:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch recommendations" },
      { status: 500 }
    );
  }
}
