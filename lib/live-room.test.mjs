import assert from "node:assert/strict";
import { test } from "node:test";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/lib/live-room") return nextResolve(new URL("./live-room.ts", import.meta.url).href, context);
    return nextResolve(specifier, context);
  },
});

const { MAX_LIVE_SIGNAL_BYTES, iceServers, isPeerId, shouldInitiateOffer, validateLiveSignal } = await import("./live-room.ts");

const peerA = "00000000000000000000000a";
const peerB = "00000000000000000000000b";

test("accepts only well-formed offer, answer and ice signals", () => {
  for (const type of ["offer", "answer", "ice"]) {
    assert.deepEqual(validateLiveSignal({ to: peerA, type, payload: "{}" }).data, { to: peerA, type, payload: "{}" });
  }
  assert.ok(validateLiveSignal(null).error);
  assert.ok(validateLiveSignal({ to: "not-a-peer", type: "offer", payload: "{}" }).error);
  assert.ok(validateLiveSignal({ to: peerA, type: "bye", payload: "{}" }).error);
  assert.ok(validateLiveSignal({ to: peerA, type: "offer", payload: "" }).error);
  assert.ok(validateLiveSignal({ to: peerA, type: "offer", payload: { sdp: "x" } }).error);
  assert.ok(validateLiveSignal({ to: peerA, type: "offer", payload: "x".repeat(MAX_LIVE_SIGNAL_BYTES + 1) }).error);
});

test("exactly one side of every pair initiates the offer", () => {
  assert.equal(shouldInitiateOffer(peerA, peerB), true);
  assert.equal(shouldInitiateOffer(peerB, peerA), false);
  assert.notEqual(shouldInitiateOffer(peerA, peerB), shouldInitiateOffer(peerB, peerA));
});

test("peer ids are 24-character hex strings", () => {
  assert.equal(isPeerId(peerA), true);
  assert.equal(isPeerId(peerA.toUpperCase()), true);
  assert.equal(isPeerId("short"), false);
  assert.equal(isPeerId(42), false);
});

test("ice servers default to STUN and reject non-STUN overrides", () => {
  assert.deepEqual(iceServers(undefined), [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ]);
  assert.deepEqual(iceServers(" stun:stun.example.org:3478 , stuns:secure.example.org "), [
    { urls: "stun:stun.example.org:3478" },
    { urls: "stuns:secure.example.org" },
  ]);
  // A TURN relay would carry media through a third party; only STUN is accepted.
  assert.deepEqual(iceServers("turn:relay.example.org,https://x.test,garbage"), [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ]);
});
