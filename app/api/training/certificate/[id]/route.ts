import { getServerSession } from "next-auth/next";
import mongoose from "mongoose";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import Training from "@/lib/database/models/Training";
import "@/lib/phase2-models";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return Response.json({ error: "Invalid workshop ID." }, { status: 400 });
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== "student" || !mongoose.isValidObjectId(session.user.id)) {
      return Response.json({ error: "Active student sign-in is required." }, { status: 401 });
    }
    await connectToDatabase();
    const student = await User.findOne({ _id: session.user.id, role: "student", status: "active" }).select("name").lean();
    if (!student) return Response.json({ error: "Active student sign-in is required." }, { status: 401 });
    const workshop = await Training.findOne({ _id: id, attendees: student._id, "certificates.user": student._id })
      .populate<{ company: { name: string } | null }>("company", "name").lean();
    const certificate = workshop?.certificates?.find(item => String(item.user) === String(student._id));
    if (!workshop || !workshop.company || !certificate) return Response.json({ error: "Certificate not found." }, { status: 404 });
    return Response.json({
      certificate: {
        id: certificate._id, student: student.name, workshop: workshop.title,
        company: workshop.company.name, startsAt: workshop.startsAt, issuedAt: certificate.issuedAt,
      },
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("GET /api/training/certificate/[id]:", error);
    return Response.json({ error: "Could not load certificate." }, { status: 500 });
  }
}
