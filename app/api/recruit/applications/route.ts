import { NextRequest, NextResponse } from "next/server";
import type { Types } from "mongoose";
import { getActiveEmployer } from "@/lib/employer-auth";
import "@/lib/database/models/User";

export async function GET(req: NextRequest) {
  try {
    const recruiter = await getActiveEmployer();
    if (!recruiter) {
      return NextResponse.json(
        { success: false, error: "Only recruiters can access this endpoint" },
        { status: 403 }
      );
    }
    const { Application } = await import("@/lib/phase2-models");

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, Math.min(50, parseInt(searchParams.get("limit") || "10", 10)));
    const skip = (page - 1) * limit;
    const status = searchParams.get("status");
    const sort = searchParams.get("sort") || "-appliedDate";

    const filter: Record<string, any> = { company: recruiter.company };

    if (status && ["applied", "reviewing", "shortlisted", "interviewing", "offered", "offer_accepted", "offer_declined", "rejected", "accepted", "withdrawn"].includes(status)) {
      filter.status = status;
    }

    const [applications, total] = await Promise.all([
      Application.find(filter)
        .populate<{ internship: { _id: Types.ObjectId; title: string; location: string; experienceLevel: string; blindReview?: boolean } | null }>("internship", "title location experienceLevel blindReview")
        .populate("student", "name studentId")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      Application.countDocuments(filter),
    ]);

    return NextResponse.json({
      success: true,
      data: applications.map(application => {
        const initialReview = application.status === "applied" || application.status === "reviewing";
        if (initialReview && (application.internship?.blindReview || !application.internship)) {
          return {
            _id: application._id,
            internship: application.internship,
            status: application.status,
            appliedDate: application.appliedDate,
            anonymous: true,
          };
        }
        return application;
      }),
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
