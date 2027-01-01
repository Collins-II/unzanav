import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import mongoose from "mongoose";

async function getModels() {
  const User = (await import("@/lib/database/models/User")).default;
  const Conversation = (await import("@/lib/database/models/Conversation")).default;
  const Message = (await import("@/lib/database/models/Message")).default;
  return { User, Conversation, Message };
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

    const { Conversation } = await getModels();
    const skip = (page - 1) * limit;

    const [conversations, total] = await Promise.all([
      Conversation.find({ members: session.user.id })
        .populate("members", "name email")
        .populate("lastMessage.sender", "name email")
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Conversation.countDocuments({ members: session.user.id }),
    ]);

    return NextResponse.json({
      conversations,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Failed to fetch conversations:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { type, otherUserId, name, members } = await req.json();

    const { Conversation } = await getModels();
    const userId = new mongoose.Types.ObjectId(session.user.id);

    if (type === "direct") {
      if (!otherUserId) {
        return NextResponse.json({ error: "Missing otherUserId" }, { status: 400 });
      }

      const otherUser = new mongoose.Types.ObjectId(otherUserId);
      const directKey = [userId.toString(), otherUser.toString()].sort().join(":");

      let conversation = await Conversation.findOne({ directKey });

      if (!conversation) {
        conversation = await Conversation.create({
          type: "direct",
          members: [userId, otherUser],
          createdBy: userId,
          directKey,
        });
      }

      return NextResponse.json(await conversation.populate("members", "name email"));
    } else if (type === "group") {
      if (!name || !members?.length) {
        return NextResponse.json(
          { error: "Missing name or members for group" },
          { status: 400 }
        );
      }

      const conversation = await Conversation.create({
        type: "group",
        name,
        members: [userId],
        invites: members.map((member: string) => ({ user: member, invitedBy: userId })),
        createdBy: userId,
      });

      return NextResponse.json(await conversation.populate("members", "name email"));
    }

    return NextResponse.json({ error: "Invalid conversation type" }, { status: 400 });
  } catch (error) {
    console.error("Failed to create conversation:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
