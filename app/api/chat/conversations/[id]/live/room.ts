import { NextResponse } from "next/server";
import { getChatUserId, getMemberConversation } from "@/lib/chat";
import LiveParticipant from "@/lib/database/models/LiveParticipant";
import { LIVE_PRESENCE_FRESH_MS, type LiveParticipantInfo } from "@/lib/live-room";

/** Only group members may see or use the live room. */
export async function memberLiveRoom(conversationId: string) {
  const userId = await getChatUserId();
  if (!userId) return { response: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  const conversation = await getMemberConversation(conversationId, userId);
  if (!conversation) return { response: NextResponse.json({ error: "Conversation not found." }, { status: 404 }) };
  if (conversation.type !== "group") {
    return { response: NextResponse.json({ error: "Live rooms are available in Study Circle group conversations." }, { status: 400 }) };
  }
  return { userId, conversation };
}

/** Participants seen recently; the TTL index only prunes about once a minute. */
export async function liveRoster(conversationId: string): Promise<LiveParticipantInfo[]> {
  const participants = await LiveParticipant.find({
    conversation: conversationId,
    lastSeenAt: { $gte: new Date(Date.now() - LIVE_PRESENCE_FRESH_MS) },
  }).sort({ _id: 1 }).lean();
  return participants.map((participant) => ({
    peerId: participant.peerId.toString(),
    userId: participant.user.toString(),
  }));
}
