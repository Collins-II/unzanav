import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import { Connection, StudentProfessionalProfile } from "@/lib/phase1-models";
import { Application } from "@/lib/phase2-models";

export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== "student" || !session.user.id || !session.user.studentId) {
      return Response.json({ error: "Student sign-in required." }, { status: 401 });
    }
    await connectToDatabase();
    if (!await User.exists({ _id: session.user.id, studentId: session.user.studentId, role: "student", status: "active" })) {
      return Response.json({ error: "Active student account required." }, { status: 403 });
    }
    const studentId = session.user.studentId;
    const [profile, connected, applied] = await Promise.all([
      StudentProfessionalProfile.findOne({ studentId }).select("professionalProfile.headline professionalProfile.bio skills.name").lean(),
      Connection.exists({ status: "connected", $or: [{ from: studentId }, { to: studentId }] }),
      Application.exists({ student: session.user.id }),
    ]);
    const earned: string[] = [];
    if (profile?.professionalProfile?.headline?.trim() && profile.professionalProfile.bio?.trim() && profile.skills?.some(skill => skill.name?.trim())) earned.push("profile_complete");
    if (connected) earned.push("first_connection");
    if (applied) earned.push("first_application");
    if (earned.length) {
      await StudentProfessionalProfile.updateOne(
        { studentId }, { $addToSet: { awards: { $each: earned } } },
        { upsert: true, setDefaultsOnInsert: true }
      );
    }
    const updated = await StudentProfessionalProfile.findOne({ studentId }).select("awards").lean();
    return Response.json({ awards: updated?.awards ?? [] }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("POST /api/profile/achievements:", error);
    return Response.json({ error: "Could not update achievements." }, { status: 500 });
  }
}
