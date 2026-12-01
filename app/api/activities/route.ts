import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";

async function getModels() {
  const Activity = (await import("@/lib/database/models/Activity")).default;
  const User = (await import("@/lib/database/models/User")).default;
  return { Activity, User };
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const type = searchParams.get("type");

    const { Activity } = await getModels();
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = { user: session.user.id };
    if (type) {
      filter.type = type;
    }

    const [activities, total] = await Promise.all([
      Activity.find(filter)
        .populate("actor", "name email")
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Activity.countDocuments(filter),
    ]);

    return NextResponse.json({
      activities,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Failed to fetch activities:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const activityId = searchParams.get("id");
    const { isRead } = await req.json();

    if (!activityId) {
      return NextResponse.json({ error: "Missing activity id" }, { status: 400 });
    }

    const { Activity } = await getModels();

    const activity = await Activity.findByIdAndUpdate(
      activityId,
      { isRead },
      { new: true }
    ).populate("actor", "name email");

    if (!activity || activity.user.toString() !== session.user.id) {
      return NextResponse.json({ error: "Activity not found" }, { status: 404 });
    }

    return NextResponse.json(activity);
  } catch (error) {
    console.error("Failed to update activity:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
