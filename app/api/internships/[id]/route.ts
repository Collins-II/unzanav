import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/database";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await connectToDatabase();
    const { Internship } = await import("@/lib/phase2-models");

    const internship = await Internship.findById(id)
      .populate<{ company: { name: string; logo?: string; industry: string; website?: string; verified: boolean } | null }>("company", "name logo industry website verified")
      .lean()
      .exec();

    if (!internship || internship.status === "pending_review" || internship.status === "rejected" || !internship.company?.verified) {
      return NextResponse.json({ success: false, error: "Internship not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: internship,
    });
  } catch (error) {
    console.error("GET /api/internships/[id]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch internship details" },
      { status: 500 }
    );
  }
}

export async function PUT() {
  return NextResponse.json({ success: false, error: "Use the employer workspace to submit changes for review." }, { status: 410 });
}

export async function DELETE() {
  return NextResponse.json({ success: false, error: "Use the employer workspace to close a listing." }, { status: 410 });
}
