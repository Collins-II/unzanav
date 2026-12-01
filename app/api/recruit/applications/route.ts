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
    const { Application, Recruiter } = await import("@/lib/phase2-models");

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
    const sort = searchParams.get("sort") || "-appliedDate";

    const filter: Record<string, any> = { company: recruiter.company };

    if (status && ["applied", "reviewing", "shortlisted", "rejected", "accepted", "withdrawn"].includes(status)) {
      filter.status = status;
    }

    const [applications, total] = await Promise.all([
      Application.find(filter)
        .populate("internship", "title location experienceLevel")
        .populate("student", "firstName lastName email")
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
    console.error("GET /api/recruit/applications:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch applications" },
      { status: 500 }
    );
  }
}
