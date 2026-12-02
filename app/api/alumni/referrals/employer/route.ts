import mongoose from "mongoose";
import { getActiveEmployer } from "@/lib/employer-auth";
import Referral from "@/lib/database/models/AlumniReferral";
import "@/lib/database/models/User";
import { Application } from "@/lib/phase2-models";

export async function GET(request: Request) {
  try {
    const employer = await getActiveEmployer();
    if (!employer) return Response.json({ error: "Employer access is unavailable." }, { status: 403 });
    const id = new URL(request.url).searchParams.get("applicationId");
    if (!id || !mongoose.isValidObjectId(id)) return Response.json({ error: "Invalid application ID." }, { status: 400 });
    const application = await Application.findOne({ _id: id, company: employer.company })
      .populate<{ internship: { blindReview?: boolean } | null }>("internship", "blindReview").lean();
    if (!application) return Response.json({ error: "Application not found." }, { status: 404 });
    if (application.status === "withdrawn" || (["applied", "reviewing"].includes(application.status) && (!application.internship || application.internship.blindReview))) {
      return Response.json({ referrals: [] }, { headers: { "Cache-Control": "private, no-store" } });
    }
    const referrals = await Referral.find({ application: id, status: "shared" })
      .select("alumni recommendation createdAt").populate<{ alumni: { name: string } | null }>({
        path: "alumni", select: "name", match: { role: "student", status: "active", alumniVerified: true },
      }).lean();
    return Response.json({ referrals: referrals.filter(item => item.alumni) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("GET /api/alumni/referrals/employer:", error);
    return Response.json({ error: "Could not load referrals." }, { status: 500 });
  }
}
