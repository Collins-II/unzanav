import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
import { Types } from "mongoose";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== "student") return NextResponse.json({ error: "Student sign-in required" }, { status: 401 });
    const { id } = await params;
    await connectToDatabase();
    const { Company } = await import("@/lib/phase2-models");
    const company = await Company.findById(id).select("followers").lean();
    if (!company) return NextResponse.json({ error: "Company not found" }, { status: 404 });
    return NextResponse.json({ following: (company.followers ?? []).some(follower => String(follower) === session.user.id) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("GET /api/companies/[id]/follow:", error);
    return NextResponse.json({ error: "Failed to load follow status" }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== "student") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { Company } = await import("@/lib/phase2-models");

    const company = await Company.findOneAndUpdate(
      { _id: id, followers: { $ne: session.user.id } },
      [
        { $set: { followers: { $concatArrays: [{ $ifNull: ["$followers", []] }, [new Types.ObjectId(session.user.id)]] } } },
        { $set: { followersCount: { $size: "$followers" } } },
      ], { new: true }
    ).lean();
    if (!company) return NextResponse.json({ success: false, error: "Company not found or already followed" }, { status: 409 });

    return NextResponse.json({
      success: true,
      message: "Successfully followed company",
      followersCount: company.followersCount,
    });
  } catch (error) {
    console.error("POST /api/companies/[id]/follow:", error);
    return NextResponse.json(
      { success: false, error: "Failed to follow company" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== "student") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { Company } = await import("@/lib/phase2-models");

    const company = await Company.findOneAndUpdate(
      { _id: id, followers: session.user.id },
      [
        { $set: { followers: { $filter: { input: { $ifNull: ["$followers", []] }, as: "follower", cond: { $ne: ["$$follower", new Types.ObjectId(session.user.id)] } } } } },
        { $set: { followersCount: { $size: "$followers" } } },
      ], { new: true }
    ).lean();
    if (!company) return NextResponse.json({ success: false, error: "Company not found or not followed" }, { status: 409 });

    return NextResponse.json({
      success: true,
      message: "Successfully unfollowed company",
      followersCount: company.followersCount,
    });
  } catch (error) {
    console.error("DELETE /api/companies/[id]/follow:", error);
    return NextResponse.json(
      { success: false, error: "Failed to unfollow company" },
      { status: 500 }
    );
  }
}
