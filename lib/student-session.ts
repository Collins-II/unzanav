import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";

export async function getStudentSession() {
  const session = await getServerSession(authOptions);
  const user = session?.user;
  if (!user?.id || user.role !== "student" || !user.studentId) return null;
  return { id: user.id, studentId: user.studentId };
}
