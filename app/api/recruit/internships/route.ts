import { NextRequest, NextResponse } from "next/server";
import { getActiveEmployer } from "@/lib/employer-auth";
import { POST as submitInternship } from "@/app/api/employer/internships/route";

export async function GET(req: NextRequest) {
  try {
    const recruiter = await getActiveEmployer();
    if (!recruiter) return NextResponse.json({ success: false, error: "Only recruiters can access this endpoint" }, { status: 403 });
    const { Internship } = await import("@/lib/phase2-models");
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, Math.min(50, parseInt(searchParams.get("limit") || "10", 10)));
    const status = searchParams.get("status");
    const filter: Record<string, unknown> = { company: recruiter.company };
    if (status && ["active", "closed", "filled", "pending_review", "rejected"].includes(status)) filter.status = status;
    const [internships, total] = await Promise.all([
      Internship.find(filter).select("title location remote salary experienceLevel status applicationsCount postedDate")
        .sort(searchParams.get("sort") || "-postedDate").skip((page - 1) * limit).limit(limit).lean().exec(),
      Internship.countDocuments(filter),
    ]);
    return NextResponse.json({ success: true, data: internships, pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
  } catch (error) {
    console.error("GET /api/recruit/internships:", error);
    return NextResponse.json({ success: false, error: "Failed to fetch internships" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  return submitInternship(req);
}
