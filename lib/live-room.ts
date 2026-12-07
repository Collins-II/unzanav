/** Mesh calls grow quadratically; eight keeps bandwidth usable on student laptops. */
export const MAX_LIVE_PARTICIPANTS = 8;
/** A participant disappears from the roster after this long without polling. */
export const LIVE_PRESENCE_FRESH_MS = 25_000;
/** How often a participant polls for signals (which also refreshes presence). */
export const LIVE_SIGNAL_POLL_MS = 1_500;
/** SDP offers stay well under this; anything larger is not a WebRTC signal. */
export const MAX_LIVE_SIGNAL_BYTES = 16 * 1024;

export type LiveSignalType = "offer" | "answer" | "ice";
export type LiveSignalDraft = { to: string; type: LiveSignalType; payload: string };
export type LiveParticipantInfo = { peerId: string; userId: string };

export const isPeerId = (value: unknown): value is string =>
  typeof value === "string" && /^[a-f0-9]{24}$/i.test(value);

export function validateLiveSignal(
  input: unknown
): { data: LiveSignalDraft; error?: never } | { error: string; data?: never } {
  if (!input || typeof input !== "object") return { error: "Provide the signal details." };
  const body = input as Record<string, unknown>;
  if (!isPeerId(body.to)) return { error: "Choose a valid participant to signal." };
  if (body.type !== "offer" && body.type !== "answer" && body.type !== "ice") {
    return { error: "Use an offer, answer or ice signal." };
  }
  if (typeof body.payload !== "string" || !body.payload || body.payload.length > MAX_LIVE_SIGNAL_BYTES) {
    return { error: "The signal payload must be a non-empty string within 16 KB." };
  }
  return { data: { to: body.to, type: body.type, payload: body.payload } };
}

/**
 * Exactly one side of each pair starts the offer, so two peers can never
 * negotiate against each other (no WebRTC "glare"). Both sides evaluate the
 * same rule: the peer with the smaller id calls first.
 */
export function shouldInitiateOffer(selfPeerId: string, otherPeerId: string) {
  return selfPeerId.toLowerCase() < otherPeerId.toLowerCase();
}

const DEFAULT_STUN_URLS = ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"];

/**
 * STUN servers only learn the caller's public address for NAT discovery;
 * audio, video and documents flow directly between the students.
 */
export function iceServers(raw = process.env.NEXT_PUBLIC_STUN_URLS): { urls: string }[] {
  const urls = (raw ?? "")
    .split(",")
    .map((url) => url.trim())
    .filter((url) => /^stuns?:[^\s,/\\]+$/i.test(url));
  return (urls.length ? urls : DEFAULT_STUN_URLS).map((value) => ({ urls: value }));
}
