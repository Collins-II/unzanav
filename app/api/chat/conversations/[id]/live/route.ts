import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { withDatabaseErrorHandling } from "@/lib/database/errors";
import LiveParticipant from "@/lib/database/models/LiveParticipant";
import LiveSignal from "@/lib/database/models/LiveSignal";
import { isPeerId, MAX_LIVE_PARTICIPANTS } from "@/lib/live-room";
import { liveRoster, memberLiveRoom } from "./room";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

export const GET = withDatabaseErrorHandling(async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  const access = await memberLiveRoom(id);
  if (access.response) return access.response;
  return NextResponse.json(
    { participants: await liveRoster(id), capacity: MAX_LIVE_PARTICIPANTS },
    { headers: { "Cache-Control": "no-store" } }
  );
}, "chat.live.roster", "Unable to check the live room right now.");

export const POST = withDatabaseErrorHandling(async function POST(_request: Request, { params }: Context) {
  const { id } = await params;
  const access = await memberLiveRoom(id);
  if (access.response) return access.response;
  const others = (await liveRoster(id)).filter((participant) => participant.userId !== access.userId);
  if (others.length >= MAX_LIVE_PARTICIPANTS) {
    return NextResponse.json(
      { error: `The live room is full (${MAX_LIVE_PARTICIPANTS} participants). Try again when someone leaves.` },
      { status: 409 }
    );
  }
  // One seat per member: joining again (a reload or second tab) takes over the seat.
  const peerId = new mongoose.Types.ObjectId();
  await LiveParticipant.findOneAndUpdate(
    { conversation: id, user: access.userId },
    { $set: { peerId, lastSeenAt: new Date() } },
    { upsert: true }
  );
  return NextResponse.json({ peerId: peerId.toString(), participants: others }, { status: 201 });
}, "chat.live.join", "Unable to join the live room right now.");

export const DELETE = withDatabaseErrorHandling(async function DELETE(request: Request, { params }: Context) {
  const { id } = await params;
  const access = await memberLiveRoom(id);
  if (access.response) return access.response;
  const body = await request.json();
  if (!isPeerId(body?.peerId)) return NextResponse.json({ error: "Invalid live room seat." }, { status: 400 });
  // Scoped to the member's own current seat: nobody can remove another participant.
  const result = await LiveParticipant.deleteOne({ conversation: id, user: access.userId, peerId: body.peerId });
  if (result.deletedCount) {
    await LiveSignal.deleteMany({ conversation: id, $or: [{ to: body.peerId }, { from: body.peerId }] });
  }
  return NextResponse.json({ left: true });
}, "chat.live.leave", "Unable to leave the live room right now.");
