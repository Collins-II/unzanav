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
    const conversationId = searchParams.get("conversationId");

    const { Message, Conversation } = await getModels();

    if (!conversationId) {
      return NextResponse.json({ error: "Missing conversationId" }, { status: 400 });
    }

    const skip = (page - 1) * limit;

    const [messages, total] = await Promise.all([
      Message.find({ conversation: conversationId, deletedAt: null })
        .populate("sender", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Message.countDocuments({ conversation: conversationId, deletedAt: null }),
    ]);

    return NextResponse.json({
      messages: messages.reverse(),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Failed to fetch messages:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { conversationId, text } = await req.json();

    if (!conversationId || !text?.trim()) {
      return NextResponse.json(
        { error: "Missing conversationId or text" },
        { status: 400 }
      );
    }

    const { Message, Conversation } = await getModels();

    // Verify user is part of conversation
    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.members.includes(new mongoose.Types.ObjectId(session.user.id))) {
      return NextResponse.json({ error: "Not a member of this conversation" }, { status: 403 });
    }

    const message = await Message.create({
      conversation: conversationId,
      sender: session.user.id,
      text: text.trim(),
    });

    // Update conversation's last message
    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: {
        text: text.trim(),
        sender: session.user.id,
        createdAt: new Date(),
      },
    });

    const populatedMessage = await message.populate("sender", "name email");

    return NextResponse.json(populatedMessage, { status: 201 });
  } catch (error) {
    console.error("Failed to create message:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const messageId = searchParams.get("messageId");

    if (!messageId) {
      return NextResponse.json({ error: "Missing messageId" }, { status: 400 });
    }

    const { Message } = await getModels();

    const message = await Message.findById(messageId);
    if (!message) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    if (message.sender.toString() !== session.user.id) {
      return NextResponse.json({ error: "Cannot delete message" }, { status: 403 });
    }

    await Message.findByIdAndUpdate(messageId, { deletedAt: new Date() });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete message:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
