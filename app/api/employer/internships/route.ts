import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { getActiveEmployer } from "@/lib/employer-auth";
import { internshipDraftSchema } from "@/lib/internship-draft";

export async function GET() {
  try {
    const employer = await getActiveEmployer();
    if (!employer) return NextResponse.json({ error: "Employer access is unavailable." }, { status: 403 });
    const { Internship, Company } = await import("@/lib/phase2-models");
    const [company, listings] = await Promise.all([
      Company.findById(employer.company).select("name").lean(),
      Internship.find({ company: employer.company }).select("title description location industry duration remote blindReview requiredSkills minimumCumulativeAverage startDate status reviewReason applicationDeadline applicationsCount").sort({ postedDate: -1 }).limit(101).lean(),
    ]);
    return NextResponse.json({ company, listings: listings.slice(0, 100), hasMore: listings.length > 100 }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("GET /api/employer/internships:", error);
    return NextResponse.json({ error: "Could not load internships." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const employer = await getActiveEmployer();
    if (!employer) return NextResponse.json({ error: "Employer access is unavailable." }, { status: 403 });
    let body: unknown;
    try { body = await request.json(); } catch (error) {
      if (error instanceof SyntaxError) return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
      throw error;
    }
    const parsed = internshipDraftSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Check the internship details and dates." }, { status: 400 });
    const deadline = new Date(parsed.data.applicationDeadline);
    const start = new Date(parsed.data.startDate);
    if (deadline.getTime() <= Date.now() || start < deadline) {
      return NextResponse.json({ error: "The deadline must be in the future and no later than the start date." }, { status: 400 });
    }
    const { Internship, Company } = await import("@/lib/phase2-models");
    const listing = await mongoose.connection.transaction(async (session) => {
      const [created] = await Internship.create([{
        ...parsed.data, company: employer.company, applicationDeadline: deadline, startDate: start,
        status: "pending_review", reviewRevision: 1,
      }], { session });
      const result = await Company.updateOne({ _id: employer.company, verified: true }, { $inc: { internshipsPosted: 1 } }, { session });
      if (!result.matchedCount) throw new Error("Company is no longer approved");
      return created;
    });
    return NextResponse.json({ id: String(listing._id) }, { status: 201 });
  } catch (error) {
    console.error("POST /api/employer/internships:", error);
    return NextResponse.json({ error: "Could not create internship." }, { status: 500 });
  }
}
