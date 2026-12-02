import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import { matchRequiredSkills } from "@/lib/skill-matching";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== "student" || !session.user.studentId) {
      return Response.json({ error: "Student sign-in required." }, { status: 401 });
    }
    await connectToDatabase();
    if (!await User.exists({ _id: session.user.id, studentId: session.user.studentId, role: "student", status: "active" })) {
      return Response.json({ error: "Active student account required." }, { status: 403 });
    }
    const { StudentProfessionalProfile, AcademicRecord } = await import("@/lib/phase1-models");
    const { Company, Internship } = await import("@/lib/phase2-models");
    const profile = await StudentProfessionalProfile.findOne({ studentId: session.user.studentId }).select("skills.name academicInfo.useAcademicForMatching").lean();
    const skills = (profile?.skills ?? []).map(skill => skill.name).filter((name): name is string => typeof name === "string");
    if (!skills.length) return Response.json({ recommendations: [], hasSkills: false, truncated: false }, { headers: { "Cache-Control": "private, no-store" } });
    const academicOptIn = profile?.academicInfo?.useAcademicForMatching === true;
    const academicRecord = academicOptIn
      ? await AcademicRecord.findOne({ studentId: session.user.studentId, verificationDate: { $type: "date", $lte: new Date() } }).select("cumulativeAverage").lean()
      : null;
    const average = academicRecord?.cumulativeAverage;
    const hasVerifiedAverage = typeof average === "number" && Number.isFinite(average) && average >= 0 && average <= 5;
    const companies = await Company.find({ verified: true }).select("_id").lean();
    const internships = await Internship.find({
      company: { $in: companies.map(company => company._id) },
      status: "active", applicationDeadline: { $gt: new Date() },
    }).select("title company location requiredSkills minimumCumulativeAverage postedDate")
      .populate("company", "name").sort({ postedDate: -1, _id: -1 }).limit(501).lean();
    const recommendations = internships.slice(0, 500).map(internship => {
      const minimum = internship.minimumCumulativeAverage;
      const academicMatch = typeof minimum !== "number" ? "not-specified"
        : !academicOptIn ? "not-used"
          : !hasVerifiedAverage ? "unavailable"
            : average >= minimum ? "meets" : "below";
      return { internship, match: matchRequiredSkills(skills, internship.requiredSkills ?? []), academicMatch };
    }).filter(entry => entry.match.matched.length > 0)
      .sort((a, b) => b.match.score - a.match.score || Number(b.academicMatch === "meets") - Number(a.academicMatch === "meets") || b.match.matched.length - a.match.matched.length)
      .slice(0, 10);
    return Response.json({ recommendations, hasSkills: true, academicOptIn, academicAvailable: hasVerifiedAverage, truncated: internships.length > 500 }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("GET /api/recommendations/internships:", error);
    return Response.json({ error: "Could not load skill matches." }, { status: 500 });
  }
}
