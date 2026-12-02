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
let student;
let claimed;
let updates;
let requests;
let deliveryStatus;
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./database/models/User.ts", import.meta.url).href, { defaultExport: {
  findOne: () => ({ select() { return this; }, lean: async () => student }),
} });
mock.module(new URL("./phase2-models.ts", import.meta.url).href, { namedExports: { Application: {
  find: () => ({ select() { return this; }, sort() { return this; }, limit() { return this; }, lean: async () => [{ _id: "application" }] }),
  findOneAndUpdate: (filter, update) => {
    claimed = { ...update.$set };
    return { select() { return this; }, lean: async () => ({ _id: "application", student: "student", interview: { scheduledAt: new Date(Date.now() + 60_000) } }) };
  },
  exists: async () => true,
  updateOne: async (filter, update) => { updates.push({ filter, update }); return { matchedCount: 1 }; },
} } });
const { GET } = await import("../app/api/jobs/interview-reminders/route.ts");
beforeEach(() => {
  process.env.CRON_SECRET = "a".repeat(32);
  process.env.SENDGRID_API_KEY = "test-key";
  process.env.SENDGRID_FROM_EMAIL = "sender@example.invalid";
  student = { email: "student@example.invalid", notifications: { email: true } };
  claimed = undefined; updates = []; requests = []; deliveryStatus = 202;
  mock.method(globalThis, "fetch", async (url, options) => {
    requests.push({ url, options });
    return new Response(null, { status: deliveryStatus });
  });
});
const request = (secret = "a".repeat(32)) => new Request("http://localhost/api/jobs/interview-reminders", { headers: { authorization: `Bearer ${secret}` } });

test("the scheduler requires its secret and sends one claimed reminder", async () => {
  assert.equal((await GET(request("wrong"))).status, 401);
  const response = await GET(request());
  assert.deepEqual(await response.json(), { sent: 1, skipped: 0, failed: 0 });
  assert.ok(claimed["interview.reminderClaimId"]);
  assert.equal(requests.length, 1);
  assert.equal(JSON.parse(requests[0].options.body).personalizations[0].to[0].email, student.email);
  assert.ok(updates[0].update.$set["interview.reminderSentAt"] instanceof Date);
});

test("opted-out students are skipped and delivery failures release the claim", async () => {
  student.notifications.email = false;
  assert.deepEqual(await (await GET(request())).json(), { sent: 0, skipped: 1, failed: 0 });
  assert.equal(requests.length, 0);
  assert.ok(updates[0].update.$set["interview.reminderSkippedAt"] instanceof Date);
  student.notifications.email = true;
  deliveryStatus = 500;
  const response = await GET(request());
  assert.equal(response.status, 503);
  assert.equal((await response.json()).failed, 1);
  assert.ok(updates.at(-1).update.$unset["interview.reminderClaimId"] === "");
});
