import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import mongoose from "mongoose";

async function getModels() {
  const User = (await import("@/lib/database/models/User")).default;
  const Connection = (await import("@/lib/database/models/Connection")).default;
  const ConnectionRequest = (await import("@/lib/database/models/ConnectionRequest")).default;
  const Activity = (await import("@/lib/database/models/Activity")).default;
  return { User, Connection, ConnectionRequest, Activity };
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "active";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");

    const { Connection, ConnectionRequest } = await getModels();
    const userId = new mongoose.Types.ObjectId(session.user.id);
    const skip = (page - 1) * limit;

    if (type === "pending") {
      const [requests, total] = await Promise.all([
        ConnectionRequest.find({
          recipient: userId,
          status: "pending",
        })
          .populate("sender", "name email studentId department")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        ConnectionRequest.countDocuments({
          recipient: userId,
          status: "pending",
        }),
      ]);

      return NextResponse.json({
        connections: requests,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      });
    }

    const [connections, total] = await Promise.all([
      Connection.find({
        $or: [{ user1: userId }, { user2: userId }],
        status: "active",
      })
        .populate({
          path: "user1 user2",
          select: "name email studentId department",
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Connection.countDocuments({
        $or: [{ user1: userId }, { user2: userId }],
        status: "active",
      }),
    ]);

    return NextResponse.json({
      connections,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Failed to fetch connections:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { recipientId, action, message } = await req.json();

    if (!recipientId) {
      return NextResponse.json({ error: "Missing recipientId" }, { status: 400 });
    }

    const { Connection, ConnectionRequest, Activity, User } = await getModels();
    const senderId = new mongoose.Types.ObjectId(session.user.id);
    const recipientIdObj = new mongoose.Types.ObjectId(recipientId);

    if (action === "send") {
      // Create connection request
      const request = await ConnectionRequest.create({
        sender: senderId,
        recipient: recipientIdObj,
        status: "pending",
        message,
      });

      // Create activity
      const user = await User.findById(senderId);
      await Activity.create({
        user: recipientIdObj,
        actor: senderId,
        type: "connection_request",
        title: `${user?.name} sent you a connection request`,
        relatedId: { userId: senderId },
      });

      return NextResponse.json(request, { status: 201 });
    } else if (action === "accept") {
      const request = await ConnectionRequest.findByIdAndUpdate(
        req.headers.get("x-request-id"),
        { status: "accepted", acceptedAt: new Date() },
        { new: true }
      );

      if (!request) {
        return NextResponse.json(
          { error: "Connection request not found" },
          { status: 404 }
        );
      }

      // Create bidirectional connection
      const connection = await Connection.create({
        user1: request.sender,
        user2: request.recipient,
        status: "active",
      });

      // Create activity for both users
      const actor = await User.findById(request.sender);
      await Promise.all([
        Activity.create({
          user: request.recipient,
          actor: request.sender,
          type: "connection_accepted",
          title: `${actor?.name} accepted your connection request`,
          relatedId: { connectionId: connection._id },
        }),
        Activity.create({
          user: request.sender,
          actor: request.recipient,
          type: "connection_accepted",
          title: `Connection accepted`,
          relatedId: { connectionId: connection._id },
        }),
      ]);

      return NextResponse.json(connection);
    } else if (action === "reject") {
      await ConnectionRequest.findByIdAndUpdate(
        req.headers.get("x-request-id"),
        { status: "rejected", rejectedAt: new Date() }
      );

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Failed to process connection:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
