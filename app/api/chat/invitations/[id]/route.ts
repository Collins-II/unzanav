import { NextResponse } from "next/server";

import { connectToDatabase } from "@/lib/database";
import { withDatabaseErrorHandling } from "@/lib/database/errors";
import Conversation from "@/lib/database/models/Conversation";
import { getChatUserId, isObjectId } from "@/lib/chat";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };

async function invitationAccess(id: string) {
  const userId = await getChatUserId();
  if (!userId) return { response: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  if (!isObjectId(id)) return { response: NextResponse.json({ error: "Invitation not found." }, { status: 404 }) };
  await connectToDatabase();
  return { userId };
}

export const POST = withDatabaseErrorHandling(async function POST(_request: Request, { params }: Context) {
  const { id } = await params;
  const access = await invitationAccess(id);
  if (access.response) return access.response;

  const conversation = await Conversation.findOneAndUpdate(
    { _id: id, type: "group", "invites.user": access.userId, members: { $ne: access.userId } },
    { $addToSet: { members: access.userId }, $pull: { invites: { user: access.userId } } },
    { new: true }
  );
  if (!conversation) return NextResponse.json({ error: "This invitation is no longer available." }, { status: 404 });
  return NextResponse.json({ id, joined: true });
}, "chat.invitations.accept", "Unable to join this study cycle right now.");

export const DELETE = withDatabaseErrorHandling(async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  const access = await invitationAccess(id);
  if (access.response) return access.response;

  const result = await Conversation.updateOne(
    { _id: id, type: "group", "invites.user": access.userId },
    { $pull: { invites: { user: access.userId } } }
  );
  if (!result.modifiedCount) return NextResponse.json({ error: "This invitation is no longer available." }, { status: 404 });
  return NextResponse.json({ id, declined: true });
}, "chat.invitations.decline", "Unable to decline this invitation right now.");
