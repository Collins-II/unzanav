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
const id = "0123456789abcdef01234567";
let session, employer, application, applicationFilter, created, update, notification;
mock.module("next-auth", { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./employer-auth.ts", import.meta.url).href, { namedExports: { getActiveEmployer: async () => employer } });
mock.module(new URL("./database/models/User.ts", import.meta.url).href, { defaultExport: {
  exists: async () => true,
  findOne: () => ({ select: () => ({ session: () => ({ lean: async () => ({ studentId: "STUDENT1" }) }) }) }),
} });
mock.module(new URL("./phase2-models.ts", import.meta.url).href, { namedExports: {
  Application: { findOne: filter => { applicationFilter = filter; return { select: () => ({ session: () => ({ lean: async () => application }) }) }; } },
} });
mock.module(new URL("./database/models/SkillAttestation.ts", import.meta.url).href, { defaultExport: {
  init: async () => {},
  create: async data => { created = data[0]; },
  updateOne: async (filter, changes) => { update = { filter, changes }; return { matchedCount: 1 }; },
} });
mock.module(new URL("./database/models/Notification.ts", import.meta.url).href, { defaultExport: {
  create: async data => { notification = data[0]; },
} });
const { default: mongoose } = await import("mongoose");
mock.method(mongoose.connection, "transaction", async callback => callback({}));
const employerRoute = await import("../app/api/employer/skill-attestations/route.ts");
const studentRoute = await import("../app/api/profile/skill-attestations/route.ts");
const request = (method, body) => new Request("http://localhost/api", { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

beforeEach(() => {
  session = { user: { id, studentId: "STUDENT1", role: "student" } };
  employer = { _id: "employer", company: "company" };
  application = null; applicationFilter = null; created = null; update = null; notification = null;
});

test("only the hiring employer with an accepted offer can propose a skill; it starts pending", async () => {
  const body = { applicationId: id, skillName: "  Data analysis  " };
  assert.equal((await employerRoute.POST(request("POST", body))).status, 403);
  assert.equal(applicationFilter.company, "company");
  assert.equal(applicationFilter.status, "offer_accepted");
  assert.equal(applicationFilter["offer.response"], "accepted");
  assert.equal(created, null);
  application = { _id: id, student: id };
  assert.equal((await employerRoute.POST(request("POST", body))).status, 201);
  assert.equal(created.status, "pending");
  assert.equal(created.skillName, "Data analysis");
  assert.equal(notification.user, id);
  employer = null;
  assert.equal((await employerRoute.POST(request("POST", body))).status, 403);
});

test("approval, decline and withdrawal are bound to the student's own request", async () => {
  for (const [action, expected, allowed] of [
    ["approve", "approved", ["pending", "declined", "revoked"]],
    ["decline", "declined", ["pending"]],
    ["revoke", "revoked", ["approved"]],
  ]) {
    assert.equal((await studentRoute.PATCH(request("PATCH", { id, action }))).status, 200);
    assert.equal(update.filter.student, id);
    assert.deepEqual(update.filter.status.$in, allowed);
    assert.equal(update.changes.$set.status, expected);
  }
  session.user.role = "employer";
  assert.equal((await studentRoute.PATCH(request("PATCH", { id, action: "approve" }))).status, 401);
});
