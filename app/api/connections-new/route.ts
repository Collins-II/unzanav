import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { connectToDatabase } from "@/lib/database";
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

    if (session.user.role !== "student" || !mongoose.isValidObjectId(session.user.id)) {
      return NextResponse.json({ error: "Student access required" }, { status: 403 });
    }
    await connectToDatabase();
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

    if (session.user.role !== "student" || !mongoose.isValidObjectId(session.user.id)) {
      return NextResponse.json({ error: "Student access required" }, { status: 403 });
    }
    const { recipientId, action, message } = await req.json();

    if (typeof recipientId !== "string" || !mongoose.isValidObjectId(recipientId) ||
        !["send", "accept", "reject"].includes(action) ||
        (message !== undefined && (typeof message !== "string" || message.length > 500))) {
      return NextResponse.json({ error: "Invalid connection details" }, { status: 400 });
    }

    await connectToDatabase();
    const { Connection, ConnectionRequest, Activity, User } = await getModels();
    const senderId = new mongoose.Types.ObjectId(session.user.id);
    const recipientIdObj = new mongoose.Types.ObjectId(recipientId);

    if (action === "send") {
      if (senderId.equals(recipientIdObj)) return NextResponse.json({ error: "Cannot connect with yourself" }, { status: 400 });
      if (!await User.exists({ _id: recipientIdObj, role: "student", status: "active" })) {
        return NextResponse.json({ error: "Recipient unavailable" }, { status: 404 });
      }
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
      const requestId = req.headers.get("x-request-id");
      if (!requestId || !mongoose.isValidObjectId(requestId)) return NextResponse.json({ error: "Invalid request ID" }, { status: 400 });
      const connection = await mongoose.connection.transaction(async transaction => {
        const request = await ConnectionRequest.findOneAndUpdate(
          { _id: requestId, recipient: senderId, sender: recipientIdObj, status: "pending" },
          { $set: { status: "accepted", acceptedAt: new Date() } },
          { new: true, session: transaction }
        );
        if (!request) return null;
        const [created] = await Connection.create([{
          user1: request.sender,
          user2: request.recipient,
          status: "active",
        }], { session: transaction });
        await Activity.create([{
          user: request.sender,
          actor: request.recipient,
          type: "connection_accepted",
          title: "Connection accepted",
          relatedId: { connectionId: created._id },
        }], { session: transaction });
        return created;
      });
      if (!connection) return NextResponse.json({ error: "Connection request not found or already handled" }, { status: 404 });
      return NextResponse.json(connection);
    } else if (action === "reject") {
      const requestId = req.headers.get("x-request-id");
      if (!requestId || !mongoose.isValidObjectId(requestId)) return NextResponse.json({ error: "Invalid request ID" }, { status: 400 });
      const result = await ConnectionRequest.updateOne(
        { _id: requestId, recipient: senderId, sender: recipientIdObj, status: "pending" },
        { $set: { status: "rejected", rejectedAt: new Date() } }
      );
      if (!result.matchedCount) return NextResponse.json({ error: "Connection request not found or already handled" }, { status: 404 });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Failed to process connection:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
