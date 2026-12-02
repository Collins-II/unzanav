import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      let url = new URL(`../${specifier.slice(2)}.ts`, import.meta.url);
      if (!existsSync(fileURLToPath(url))) url = new URL(`../${specifier.slice(2)}/index.ts`, import.meta.url);
      return nextResolve(url.href, context);
    }
    return nextResolve(specifier, context);
  },
});

let connection, profile, created, changedFilter, updates;
const dbSession = {};
mock.module("mongoose", { defaultExport: { connection: { transaction: callback => callback(dbSession) } } });
mock.module("next-auth", { namedExports: { getServerSession: async () => ({ user: { id: "user1", role: "student", studentId: "STUDENT1" } }) } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./database/models/User.ts", import.meta.url).href, { defaultExport: { exists: async () => true } });
mock.module(new URL("./phase1-models.ts", import.meta.url).href, { namedExports: {
  Connection: {
    init: async () => {},
    exists: async () => false,
    create: async value => { created.push(value); },
    findOneAndUpdate: (filter, update, options) => {
      changedFilter = filter;
      assert.equal(options.session, dbSession);
      return { lean: async () => connection };
    },
    findOneAndDelete: (filter, options) => {
      changedFilter = filter;
      assert.equal(options.session, dbSession);
      return { lean: async () => connection };
    },
  },
  StudentProfessionalProfile: {
    exists: async () => true,
    findOne: () => ({ lean: async () => profile }),
    updateMany: async (...args) => { updates.push(args); },
    updateOne: async (...args) => { updates.push(args); return { matchedCount: 1 }; },
  },
  Endorsement: { init: async () => {}, create: async value => { created.push(...value); } },
} });

const connections = await import("../app/api/connections/route.ts");
const endorsements = await import("../app/api/endorsements/route.ts");
const post = (handler, body) => handler(new Request("http://localhost/api", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
}));
const id = "0123456789abcdef01234567";

beforeEach(() => {
  connection = null;
  profile = { professionalProfile: { visibility: "public" }, skills: [{ name: "JavaScript" }] };
  created = [];
  changedFilter = null;
  updates = [];
});

test("connection transitions bind the action to the correct participant and state", async () => {
  for (const [action, expected] of [
    ["accept", { to: "STUDENT1", status: "pending" }],
    ["decline", { to: "STUDENT1", status: "pending" }],
    ["cancel", { from: "STUDENT1", status: "pending" }],
    ["remove", { $or: [{ from: "STUDENT1" }, { to: "STUDENT1" }], status: "connected" }],
  ]) {
    assert.equal((await post(connections.POST, { action, id })).status, 409);
    assert.deepEqual(changedFilter, { _id: id, ...expected });
  }
  assert.equal(updates.length, 0);
});

test("accepting a connection updates both profile counters in the transaction", async () => {
  connection = { from: "STUDENT2", to: "STUDENT1" };
  assert.equal((await post(connections.POST, { action: "accept", id })).status, 200);
  assert.deepEqual(updates[0][0], { studentId: { $in: ["STUDENT2", "STUDENT1"] } });
  assert.deepEqual(updates[0][1].$addToSet, { awards: "first_connection" });
  assert.equal(updates[0][2].session, dbSession);
});

test("requests use a canonical pair key and reject self-connections", async () => {
  assert.equal((await post(connections.POST, { action: "request", to: "STUDENT1" })).status, 400);
  assert.equal((await post(connections.POST, { action: "request", to: "STUDENT2" })).status, 200);
  assert.equal(created[0].pairKey, JSON.stringify(["STUDENT1", "STUDENT2"]));
});

test("endorsements require a visible existing skill and forbid self-endorsement", async () => {
  assert.equal((await post(endorsements.POST, { to: "STUDENT1", skillName: "JavaScript" })).status, 400);
  assert.equal((await post(endorsements.POST, { to: "STUDENT2", skillName: "Missing" })).status, 404);
  profile.professionalProfile.visibility = "private";
  assert.equal((await post(endorsements.POST, { to: "STUDENT2", skillName: "JavaScript" })).status, 404);
  assert.equal(created.length, 0);
  profile.professionalProfile.visibility = "public";
  assert.equal((await post(endorsements.POST, { to: "STUDENT2", skillName: "JavaScript" })).status, 201);
  assert.deepEqual(created[0], { from: "STUDENT1", to: "STUDENT2", skillName: "JavaScript" });
  assert.equal(updates[0][2].session, dbSession);
});
