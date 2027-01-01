import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/server") return nextResolve("next/server.js", context);
    if (specifier.startsWith("@/")) {
      let url = new URL(`../${specifier.slice(2)}.ts`, import.meta.url);
      if (!existsSync(fileURLToPath(url))) url = new URL(`../${specifier.slice(2)}/index.ts`, import.meta.url);
      return nextResolve(url.href, context);
    }
    return nextResolve(specifier, context);
  },
});

const userId = "000000000000000000000001";
const circleId = "000000000000000000000002";
let authenticated;
let acceptResult;
let declineResult;
let calls;

mock.module(new URL("./chat.ts", import.meta.url).href, {
  namedExports: {
    getChatUserId: async () => authenticated ? userId : null,
    isObjectId: (id) => typeof id === "string" && /^[a-f0-9]{24}$/.test(id),
  },
});
mock.module(new URL("./database/index.ts", import.meta.url).href, {
  namedExports: { connectToDatabase: async () => {} },
});
mock.module(new URL("./database/models/Conversation.ts", import.meta.url).href, {
  defaultExport: {
    findOneAndUpdate: async (query, update, options) => {
      calls.accept = { query, update, options };
      return acceptResult;
    },
    updateOne: async (query, update) => {
      calls.decline = { query, update };
      return declineResult;
    },
  },
});

const api = await import("../app/api/chat/invitations/[id]/route.ts");
const context = { params: Promise.resolve({ id: circleId }) };
const request = (method) => new Request(`http://localhost/api/chat/invitations/${circleId}`, { method });

beforeEach(() => {
  authenticated = true;
  acceptResult = { _id: circleId };
  declineResult = { modifiedCount: 1 };
  calls = {};
});

test("study-cycle invitations require authentication and valid invitation links", async () => {
  authenticated = false;
  assert.equal((await api.POST(request("POST"), context)).status, 401);
  assert.equal((await api.DELETE(request("DELETE"), context)).status, 401);

  authenticated = true;
  const invalidContext = { params: Promise.resolve({ id: "not-an-id" }) };
  assert.equal((await api.POST(request("POST"), invalidContext)).status, 404);
  assert.deepEqual(calls, {});
});

test("accepting moves only the invited member into the private cycle", async () => {
  const response = await api.POST(request("POST"), context);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { id: circleId, joined: true });
  assert.deepEqual(calls.accept.query, {
    _id: circleId,
    type: "group",
    "invites.user": userId,
    members: { $ne: userId },
  });
  assert.deepEqual(calls.accept.update, {
    $addToSet: { members: userId },
    $pull: { invites: { user: userId } },
  });

  acceptResult = null;
  assert.equal((await api.POST(request("POST"), context)).status, 404);
});

test("declining removes only the current user's pending invitation", async () => {
  const response = await api.DELETE(request("DELETE"), context);
  assert.equal(response.status, 200);
  assert.deepEqual(calls.decline, {
    query: { _id: circleId, type: "group", "invites.user": userId },
    update: { $pull: { invites: { user: userId } } },
  });

  declineResult = { modifiedCount: 0 };
  assert.equal((await api.DELETE(request("DELETE"), context)).status, 404);
});
