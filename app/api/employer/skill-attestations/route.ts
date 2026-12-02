import { z } from "zod";
import mongoose from "mongoose";
import { getActiveEmployer } from "@/lib/employer-auth";
import User from "@/lib/database/models/User";
import SkillAttestation from "@/lib/database/models/SkillAttestation";
import { Application } from "@/lib/phase2-models";
import Notification from "@/lib/database/models/Notification";

const schema = z.object({
  applicationId: z.string().regex(/^[a-f\d]{24}$/i),
  skillName: z.string().trim().min(1).max(100),
});

export async function POST(request: Request) {
  try {
    const employer = await getActiveEmployer();
    if (!employer) return Response.json({ error: "Employer access is unavailable." }, { status: 403 });
    let body: unknown;
    try { body = await request.json(); } catch (error) {
      if (error instanceof SyntaxError) return Response.json({ error: "Invalid JSON." }, { status: 400 });
      throw error;
    }
    const parsed = schema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "Provide an application and skill name." }, { status: 400 });
    await SkillAttestation.init();
    const result = await mongoose.connection.transaction(async dbSession => {
      const application = await Application.findOne({
        _id: parsed.data.applicationId, company: employer.company,
        status: "offer_accepted", "offer.response": "accepted",
      }).select("student").session(dbSession).lean();
      if (!application) return "application-unavailable";
      const student = await User.findOne({ _id: application.student, role: "student", status: "active" })
        .select("studentId").session(dbSession).lean();
      if (!student) return "student-unavailable";
      await SkillAttestation.create([{
        application: application._id, company: employer.company, student: application.student,
        studentId: student.studentId, employer: employer._id,
        skillName: parsed.data.skillName, skillKey: parsed.data.skillName.toLowerCase(), status: "pending",
      }], { session: dbSession });
      await Notification.create([{
        user: application.student, type: "system_alert", title: "Skill verification request",
        message: "An employer has requested your approval to publish a skill verification.",
        actionUrl: "/profile", actionLabel: "Review request",
      }], { session: dbSession });
      return "created";
    });
    if (result === "application-unavailable") return Response.json({ error: "An accepted offer at your company is required." }, { status: 403 });
    if (result === "student-unavailable") return Response.json({ error: "Student unavailable." }, { status: 404 });
    return Response.json({ message: "Sent to the student for approval." }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return Response.json({ error: "This skill has already been submitted for this application." }, { status: 409 });
    }
    console.error("POST /api/employer/skill-attestations:", error);
    return Response.json({ error: "Could not request skill verification." }, { status: 500 });
  }
}
