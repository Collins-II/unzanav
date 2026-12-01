import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import { checkAdminAccess } from "@/lib/admin";

export async function GET(request: NextRequest, context: any) {
  try {
    const admin = await checkAdminAccess();
    await connectToDatabase();

    const { params } = context;
    const userId = params.userId;

    const user = await User.findById(userId).select("-password");

    if (!user) {
      return NextResponse.json({ success: false, error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: user });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
