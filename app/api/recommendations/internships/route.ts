import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import { IbError, listOpportunities } from "@/lib/internbridge";
import { matchRequiredSkills } from "@/lib/skill-matching";
import { getStudentSession } from "@/lib/student-session";

export async function GET() {
  try {
    const student = await getStudentSession();
    if (!student) return Response.json({ error: "Student sign-in required." }, { status: 401 });
    await connectToDatabase();
    if (!await User.exists({ _id: student.id, studentId: student.studentId, role: "student", status: "active" })) {
      return Response.json({ error: "Active student account required." }, { status: 403 });
    }
    const { StudentProfessionalProfile } = await import("@/lib/phase1-models");
    const profile = await StudentProfessionalProfile.findOne({ studentId: student.studentId }).select("skills.name").lean();
    const skills = (profile?.skills ?? []).map(skill => skill.name).filter((name): name is string => typeof name === "string");
    const headers = { "Cache-Control": "private, no-store" };
    if (!skills.length) return Response.json({ recommendations: [], hasSkills: false, truncated: false }, { headers });

    const { data, meta } = await listOpportunities({ page: 1, limit: 50 });
    const recommendations = data
      .map(opportunity => ({ opportunity, match: matchRequiredSkills(skills, opportunity.skills) }))
      .filter(entry => entry.match.matched.length > 0)
      .sort((a, b) => b.match.score - a.match.score || b.match.matched.length - a.match.matched.length)
      .slice(0, 6);
    return Response.json({ recommendations, hasSkills: true, truncated: meta.total > data.length }, { headers });
  } catch (error) {
    if (error instanceof IbError) return Response.json({ error: error.message }, { status: error.status });
    console.error("GET /api/recommendations/internships:", error);
    return Response.json({ error: "Could not load skill matches." }, { status: 500 });
  }
}
