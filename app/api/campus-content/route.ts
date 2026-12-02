import mongoose from "mongoose";
import { z } from "zod";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";

const kindSchema = z.enum(["graduate", "bursary", "resource"]);

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== "student" || !session.user.studentId) {
      return Response.json({ error: "Student sign-in required." }, { status: 401 });
    }
    const params = new URL(request.url).searchParams;
    const kind = kindSchema.safeParse(params.get("kind"));
    const rawPage = params.get("page") ?? "1";
    const search = params.get("q")?.trim() ?? "";
    if (!kind.success || !/^[1-9]\d{0,3}$/.test(rawPage) || search.length > 100 || (search && kind.data !== "resource")) return Response.json({ error: "Invalid category, page or search." }, { status: 400 });
    await connectToDatabase();
    if (!await User.exists({ _id: session.user.id, studentId: session.user.studentId, role: "student", status: "active" })) {
      return Response.json({ error: "Active student account required." }, { status: 403 });
    }
    const filter = {
      kind: kind.data, status: "published",
      ...(kind.data === "resource" ? {} : { deadline: { $gt: new Date() } }),
      ...(search ? { $or: [{ courseCode: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } }, { courseName: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } }] } : {}),
    };
    const rows = await mongoose.connection.collection("campuscontent").find(filter, {
      projection: { kind: 1, title: 1, description: 1, organization: 1, eligibility: 1, url: 1, deadline: 1, courseCode: 1, courseName: 1 },
    }).sort(kind.data === "resource" ? { courseCode: 1, title: 1, _id: 1 } : { deadline: 1, _id: 1 })
      .skip((Number(rawPage) - 1) * 20).limit(21).toArray();
    return Response.json({ rows: rows.slice(0, 20), hasMore: rows.length > 20 }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("GET /api/campus-content:", error);
    return Response.json({ error: "Could not load campus content." }, { status: 500 });
  }
}
