import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";

// Resolve the application's aliases without loading authentication or connecting to MongoDB.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/server") return nextResolve("next/server.js", context);
    if (specifier.startsWith("@/")) {
      let url = new URL(`../${specifier.slice(2)}.ts`, import.meta.url);
      if (!existsSync(fileURLToPath(url))) url = new URL(`../${specifier.slice(2)}/index.ts`, import.meta.url);
      return nextResolve(url.href, context);
    }
    // The app bundler resolves extensionless relative imports; Node needs the .ts suffix.
    if (/^\.\.?\//.test(specifier) && !/\.[a-z]+$/i.test(specifier) && context.parentURL?.includes("/app/")) {
      return nextResolve(`${specifier}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});

const { mock } = await import("node:test");

const userId = "000000000000000000000001";
const otherUserId = "000000000000000000000002";
const conversationId = "000000000000000000000003";
const myPeerId = "00000000000000000000000a";
const otherPeerId = "00000000000000000000000b";
let authenticated;
let member;
let conversationType;
let seats;
let seatHeld;
let recipientPresent;
let queuedSignals;
let calls;

mock.module(new URL("./chat.ts", import.meta.url).href, {
  namedExports: {
    getChatUserId: async () => authenticated ? userId : null,
    getMemberConversation: async () => member ? { type: conversationType } : null,
    isObjectId: (id) => typeof id === "string" && /^[a-f0-9]{24}$/.test(id),
  },
});
mock.module(new URL("./database/models/LiveParticipant.ts", import.meta.url).href, {
  defaultExport: {
    find: (query) => {
      calls.rosterQuery = query;
      return { sort: () => ({ lean: async () => seats }) };
    },
    findOneAndUpdate: (query, update, options) => {
      calls.seatUpdate = { query, update, options };
      const seat = seatHeld ? { peerId: query.peerId ?? myPeerId } : null;
      return { lean: async () => seat, then: (resolve) => resolve(seat) };
    },
    exists: async (query) => {
      calls.recipientCheck = query;
      return recipientPresent ? { _id: "x" } : null;
    },
    deleteOne: async (query) => {
      calls.seatDelete = query;
      return { deletedCount: seatHeld ? 1 : 0 };
    },
  },
});
mock.module(new URL("./database/models/LiveSignal.ts", import.meta.url).href, {
  defaultExport: {
    find: (query) => {
      calls.signalQuery = query;
      return { sort: () => ({ limit: () => ({ lean: async () => queuedSignals }) }) };
    },
    create: async (draft) => { calls.signalCreate = draft; return { _id: "x" }; },
    deleteMany: async (query) => { calls.signalDelete = query; return { deletedCount: queuedSignals.length }; },
  },
});

const liveApi = await import("../app/api/chat/conversations/[id]/live/route.ts");
const signalsApi = await import("../app/api/chat/conversations/[id]/live/signals/route.ts");
const { MAX_LIVE_PARTICIPANTS } = await import("./live-room.ts");
const context = { params: Promise.resolve({ id: conversationId }) };
const request = (method, body, query = "") => new Request(`http://localhost/api/chat/conversations/${conversationId}/live${query}`, {
  method, ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
});

const seat = (peerId, user) => ({ peerId: { toString: () => peerId }, user: { toString: () => user }, lastSeenAt: new Date() });

beforeEach(() => {
  authenticated = true;
  member = true;
  conversationType = "group";
  seats = [seat(otherPeerId, otherUserId)];
  seatHeld = true;
  recipientPresent = true;
  queuedSignals = [];
  calls = {};
});

test("every live room action requires authentication and group membership", async () => {
  const invocations = [
    () => liveApi.GET(request("GET"), context),
    () => liveApi.POST(request("POST"), context),
    () => liveApi.DELETE(request("DELETE", { peerId: myPeerId }), context),
    () => signalsApi.GET(request("GET", undefined, `/signals?peerId=${myPeerId}`), context),
    () => signalsApi.POST(request("POST", { peerId: myPeerId, to: otherPeerId, type: "offer", payload: "{}" }), context),
  ];
  for (const invoke of invocations) {
    authenticated = false;
    assert.equal((await invoke()).status, 401);
    authenticated = true;
    member = false;
    assert.equal((await invoke()).status, 404);
    member = true;
    conversationType = "direct";
    assert.equal((await invoke()).status, 400);
    conversationType = "group";
  }
  assert.deepEqual(calls, {});
});

test("joining issues a fresh seat and lists the other participants", async () => {
  const response = await liveApi.POST(request("POST"), context);
  const data = await response.json();
  assert.equal(response.status, 201);
  assert.match(data.peerId, /^[a-f0-9]{24}$/);
  assert.deepEqual(data.participants, [{ peerId: otherPeerId, userId: otherUserId }]);
  assert.deepEqual(calls.seatUpdate.query, { conversation: conversationId, user: userId });
  assert.equal(calls.seatUpdate.options.upsert, true);
  assert.ok(calls.rosterQuery.lastSeenAt.$gte instanceof Date);
});

test("a full room rejects new joins but lets current members rejoin", async () => {
  seats = Array.from({ length: MAX_LIVE_PARTICIPANTS }, (_, index) => seat(String(index).padStart(24, "0"), String(100 + index).padStart(24, "0")));
  assert.equal((await liveApi.POST(request("POST"), context)).status, 409);
  assert.equal(calls.seatUpdate, undefined);
  seats[0] = seat(myPeerId, userId); // my own seat does not count against capacity
  assert.equal((await liveApi.POST(request("POST"), context)).status, 201);
});

test("signals must be valid, from a held seat and to a present participant", async () => {
  const send = (body) => signalsApi.POST(request("POST", body), context);
  assert.equal((await send({ peerId: myPeerId, to: otherPeerId, type: "bye", payload: "{}" })).status, 400);
  seatHeld = false;
  assert.equal((await send({ peerId: myPeerId, to: otherPeerId, type: "offer", payload: "{}" })).status, 410);
  seatHeld = true;
  recipientPresent = false;
  assert.equal((await send({ peerId: myPeerId, to: otherPeerId, type: "offer", payload: "{}" })).status, 404);
  recipientPresent = true;
  const response = await send({ peerId: myPeerId, to: otherPeerId, type: "offer", payload: "{\"sdp\":\"x\"}" });
  assert.equal(response.status, 201);
  assert.deepEqual(calls.recipientCheck, { conversation: conversationId, peerId: otherPeerId });
  assert.deepEqual(calls.signalCreate, { conversation: conversationId, from: myPeerId, to: otherPeerId, type: "offer", payload: "{\"sdp\":\"x\"}" });
});

test("polling refreshes presence, drains queued signals and excludes the caller from the roster", async () => {
  seats = [seat(myPeerId, userId), seat(otherPeerId, otherUserId)];
  queuedSignals = [{ _id: "s1", from: { toString: () => otherPeerId }, type: "answer", payload: "{}" }];
  const response = await signalsApi.GET(request("GET", undefined, `/signals?peerId=${myPeerId}`), context);
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.deepEqual(data.signals, [{ from: otherPeerId, type: "answer", payload: "{}" }]);
  assert.deepEqual(data.participants, [{ peerId: otherPeerId, userId: otherUserId }]);
  assert.deepEqual(calls.seatUpdate.query, { conversation: conversationId, user: userId, peerId: myPeerId });
  assert.deepEqual(calls.signalQuery, { conversation: conversationId, to: myPeerId });
  assert.deepEqual(calls.signalDelete, { _id: { $in: ["s1"] } });

  seatHeld = false;
  assert.equal((await signalsApi.GET(request("GET", undefined, `/signals?peerId=${myPeerId}`), context)).status, 410);
});

test("leaving removes only the member's own seat and its pending signals", async () => {
  const response = await liveApi.DELETE(request("DELETE", { peerId: myPeerId }), context);
  assert.equal((await response.json()).left, true);
  assert.deepEqual(calls.seatDelete, { conversation: conversationId, user: userId, peerId: myPeerId });
  assert.deepEqual(calls.signalDelete, { conversation: conversationId, $or: [{ to: myPeerId }, { from: myPeerId }] });

  calls = {};
  assert.equal((await liveApi.DELETE(request("DELETE", { peerId: "nope" }), context)).status, 400);
  assert.equal(calls.seatDelete, undefined);
});
