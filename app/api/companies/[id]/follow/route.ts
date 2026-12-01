import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { Company } = await import("@/lib/phase2-models");

    const company = await Company.findById(params.id).exec();
    if (!company) {
      return NextResponse.json({ success: false, error: "Company not found" }, { status: 404 });
    }

    // Check if already following
    if (company.followers.includes(session.user.id)) {
      return NextResponse.json(
        { success: false, error: "You are already following this company" },
        { status: 400 }
      );
    }

    company.followers.push(session.user.id);
    company.followersCount = company.followers.length;
    await company.save();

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

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { Company } = await import("@/lib/phase2-models");

    const company = await Company.findById(params.id).exec();
    if (!company) {
      return NextResponse.json({ success: false, error: "Company not found" }, { status: 404 });
    }

    // Check if following
    const index = company.followers.indexOf(session.user.id);
    if (index === -1) {
      return NextResponse.json(
        { success: false, error: "You are not following this company" },
        { status: 400 }
      );
    }

    company.followers.splice(index, 1);
    company.followersCount = company.followers.length;
    await company.save();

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
