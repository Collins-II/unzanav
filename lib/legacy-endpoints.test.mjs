import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { createRequire, registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const nextAuthNext = pathToFileURL(createRequire(import.meta.url).resolve("next-auth/next")).href;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/server") return nextResolve("next/server.js", context);
    if (specifier === "next-auth/next") return nextResolve(nextAuthNext, context);
    if (specifier.startsWith("@/")) {
      let url = new URL(`../${specifier.slice(2)}.ts`, import.meta.url);
      if (!existsSync(fileURLToPath(url))) url = new URL(`../${specifier.slice(2)}/index.ts`, import.meta.url);
      return nextResolve(url.href, context);
    }
    return nextResolve(specifier, context);
  },
});
const recipient = "000000000000000000000001";
const sender = "000000000000000000000002";
const other = "000000000000000000000003";
const requestId = "000000000000000000000004";
let session;
let requestState;
let created;
mock.module(nextAuthNext, { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./database/models/User.ts", import.meta.url).href, { defaultExport: {} });
mock.module(new URL("./database/models/Connection.ts", import.meta.url).href, { defaultExport: {
  create: async records => { created = records[0]; return [{ _id: "connection", ...created }]; },
} });
mock.module(new URL("./database/models/Activity.ts", import.meta.url).href, { defaultExport: { create: async () => {} } });
function matches(filter) {
  return String(filter._id) === requestId && String(filter.recipient) === recipient &&
    String(filter.sender) === sender && filter.status === requestState;
}
mock.module(new URL("./database/models/ConnectionRequest.ts", import.meta.url).href, { defaultExport: {
  findOneAndUpdate: async (filter, update) => {
    if (!matches(filter)) return null;
    requestState = update.$set.status;
    return { sender, recipient };
  },
  updateOne: async (filter, update) => {
    if (!matches(filter)) return { matchedCount: 0 };
    requestState = update.$set.status;
    return { matchedCount: 1 };
  },
} });
const mongoose = (await import("mongoose")).default;
mock.method(mongoose.connection, "transaction", async fn => fn({}));
const legacy = await import("../app/api/connections-new/route.ts");
const seed = await import("../app/api/seed/route.ts");
const seedInternships = await import("../app/api/seed-internships/route.ts");
const post = (action, peer = sender) => legacy.POST(new Request("http://localhost/api/connections-new", {
  method: "POST", headers: { "x-request-id": requestId }, body: JSON.stringify({ action, recipientId: peer }),
}));
beforeEach(() => {
  session = { user: { id: recipient, role: "student" } };
  requestState = "pending"; created = undefined;
});

test("legacy sample-data seed endpoints cannot perform writes", async () => {
  assert.equal((await seed.POST()).status, 410);
  assert.equal((await seedInternships.POST()).status, 410);
});

test("only the recipient can accept or reject a pending request", async () => {
  session.user.id = other;
  assert.equal((await post("accept")).status, 404);
  assert.equal((await post("reject")).status, 404);
  assert.equal(requestState, "pending");
  assert.equal(created, undefined);
  session.user.id = recipient;
  assert.equal((await post("accept")).status, 200);
  assert.equal(requestState, "accepted");
  assert.equal(created.user1, sender);
  assert.equal((await post("reject")).status, 404);
});
