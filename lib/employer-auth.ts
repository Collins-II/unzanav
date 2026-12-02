import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import Employer from "@/lib/database/models/Employer";

export async function getActiveEmployer() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "employer" || !session.user.id ||
      typeof session.user.sessionVersion !== "number") return null;
  await connectToDatabase();
  const employer = await Employer.findOne({
    _id: session.user.id,
    active: true,
    sessionVersion: session.user.sessionVersion,
  }).lean();
  if (!employer) return null;
  const { Company } = await import("@/lib/phase2-models");
  if (!await Company.exists({ _id: employer.company, verified: true })) return null;
  return employer;
}
