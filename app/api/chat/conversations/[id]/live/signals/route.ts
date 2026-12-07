import { NextResponse } from "next/server";
import { withDatabaseErrorHandling } from "@/lib/database/errors";
import LiveParticipant from "@/lib/database/models/LiveParticipant";
import LiveSignal from "@/lib/database/models/LiveSignal";
import { isPeerId, validateLiveSignal } from "@/lib/live-room";
import { liveRoster, memberLiveRoom } from "../room";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

/** Confirms the caller still holds this seat and refreshes its presence. */
async function occupiedSeat(conversationId: string, userId: string, peerId: unknown) {
  if (!isPeerId(peerId)) return null;
  return LiveParticipant.findOneAndUpdate(
    { conversation: conversationId, user: userId, peerId },
    { $set: { lastSeenAt: new Date() } }
  ).lean();
}

const seatGone = () =>
  NextResponse.json({ error: "You are no longer in the live room. Rejoin to continue." }, { status: 410 });

export const GET = withDatabaseErrorHandling(async function GET(request: Request, { params }: Context) {
  const { id } = await params;
  const access = await memberLiveRoom(id);
  if (access.response) return access.response;
  const peerId = new URL(request.url).searchParams.get("peerId");
  if (!(await occupiedSeat(id, access.userId, peerId))) return seatGone();
  const signals = await LiveSignal.find({ conversation: id, to: peerId }).sort({ _id: 1 }).limit(50).lean();
  if (signals.length) await LiveSignal.deleteMany({ _id: { $in: signals.map((signal) => signal._id) } });
  return NextResponse.json({
    signals: signals.map((signal) => ({
      from: signal.from.toString(),
      type: signal.type,
      payload: signal.payload,
    })),
    participants: (await liveRoster(id)).filter((participant) => participant.peerId !== peerId),
  }, { headers: { "Cache-Control": "no-store" } });
}, "chat.live.signals.get", "Unable to reach the live room right now.");

export const POST = withDatabaseErrorHandling(async function POST(request: Request, { params }: Context) {
  const { id } = await params;
  const access = await memberLiveRoom(id);
  if (access.response) return access.response;
  const body = await request.json();
  const result = validateLiveSignal(body);
  if (!result.data) return NextResponse.json({ error: result.error }, { status: 400 });
  if (!(await occupiedSeat(id, access.userId, body?.peerId))) return seatGone();
  // Signals only flow between seats of the same conversation.
  if (!(await LiveParticipant.exists({ conversation: id, peerId: result.data.to }))) {
    return NextResponse.json({ error: "That participant has left the live room." }, { status: 404 });
  }
  await LiveSignal.create({ conversation: id, from: body.peerId, ...result.data });
  return NextResponse.json({ sent: true }, { status: 201 });
}, "chat.live.signals.send", "Unable to reach the live room right now.");
