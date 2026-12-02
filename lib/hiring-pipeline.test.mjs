import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { createRequire, registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const nextAuthNext = pathToFileURL(createRequire(import.meta.url).resolve("next-auth/next")).href;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next-auth/next") return nextResolve(nextAuthNext, context);
    if (specifier.startsWith("@/")) {
      let url = new URL(`../${specifier.slice(2)}.ts`, import.meta.url);
      if (!existsSync(fileURLToPath(url))) url = new URL(`../${specifier.slice(2)}/index.ts`, import.meta.url);
      return nextResolve(url.href, context);
    }
    return nextResolve(specifier, context);
  },
});
const id = "000000000000000000000001";
let session;
let employer;
let application;
let lastFilter;
let notifications;
mock.module(nextAuthNext, { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./employer-auth.ts", import.meta.url).href, { namedExports: { getActiveEmployer: async () => employer } });
mock.module(new URL("./database/models/Notification.ts", import.meta.url).href, {
  defaultExport: { create: async records => { notifications.push(...records); } },
});
mock.module(new URL("./phase2-models.ts", import.meta.url).href, {
  namedExports: { Application: {
    findOne(filter) {
      const matches = application && application._id === filter._id && application.company === filter.company &&
        application.status === filter.status && filter["interview.outcome"].$in.includes(application.interview?.outcome);
      return { select() { return this; }, session() { return this; }, lean: async () => matches ? { interview: { ...application.interview } } : null };
    },
    findOneAndUpdate(filter, update) {
      lastFilter = filter;
      const matches = application && application._id === filter._id &&
        (!filter.company || filter.company === application.company) &&
        (!filter.student || filter.student === application.student) &&
        (typeof filter.status === "string" ? filter.status === application.status : filter.status.$in.includes(application.status)) &&
        (!filter["offer.response"] || filter["offer.response"] === application.offer?.response) &&
        (!filter["interview.scheduledAt"] || Boolean(application.interview?.scheduledAt)) &&
        (!filter["interview.outcome"] || (filter["interview.outcome"].$exists === false
          ? !application.interview?.outcome
          : filter["interview.outcome"].$in.includes(application.interview?.outcome)));
      if (matches) {
        for (const [key, value] of Object.entries(update.$set)) {
          if (key.startsWith("offer.")) application.offer[key.slice(6)] = value;
          else if (key.startsWith("interview.")) application.interview[key.slice(10)] = value;
          else application[key] = value;
        }
        application.timeline.push(update.$push.timeline);
        if (update.$push.interviewHistory) application.interviewHistory.push(update.$push.interviewHistory);
      }
      return { select() { return this; }, lean: async () => matches ? { _id: id, status: application.status, student: application.student } : null };
    },
  } },
});
const { POST } = await import("../app/api/applications/[id]/pipeline/route.ts");
const { default: mongoose } = await import("mongoose");
mock.method(mongoose.connection, "transaction", async fn => fn({}));
const context = { params: Promise.resolve({ id }) };
const request = body => new Request("http://localhost/api/applications/pipeline", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
});

beforeEach(() => {
  session = { user: { id: "student-a", role: "student" } };
  employer = { _id: "employer", company: "company-a" };
  application = { _id: id, company: "company-a", student: "student-a", status: "shortlisted", timeline: [], interviewHistory: [] };
  lastFilter = undefined;
  notifications = [];
});

test("only the assigned approved employer can schedule future interviews", async () => {
  const body = { action: "schedule", scheduledAt: new Date(Date.now() + 60_000).toISOString(), location: "Campus", instructions: "Bring a portfolio" };
  employer = null;
  assert.equal((await POST(request(body), context)).status, 403);
  employer = { _id: "employer", company: "company-b" };
  assert.equal((await POST(request(body), context)).status, 409);
  employer.company = "company-a";
  assert.equal((await POST(request({ ...body, scheduledAt: new Date(Date.now() - 60_000).toISOString() }), context)).status, 400);
  assert.equal((await POST(request(body), context)).status, 200);
  assert.equal(application.status, "interviewing");
  assert.equal(application.interview.location, "Campus");
  assert.equal(notifications.length, 1);
  assert.equal(notifications[0].user, "student-a");
});

test("only the applicant can respond once to their pending offer", async () => {
  assert.equal((await POST(request({ action: "offer", letter: "Offer terms" }), context)).status, 200);
  session.user.id = "student-b";
  assert.equal((await POST(request({ action: "accept" }), context)).status, 409);
  session.user.id = "student-a";
  assert.equal((await POST(request({ action: "accept" }), context)).status, 200);
  assert.equal(application.offer.response, "accepted");
  assert.equal(application.status, "offer_accepted");
  assert.equal((await POST(request({ action: "decline" }), context)).status, 409);
  assert.equal(lastFilter["offer.response"], "pending");
});

test("interview feedback requires a scheduled interview and notifies the applicant", async () => {
  assert.equal((await POST(request({ action: "outcome", outcome: "passed", feedback: "Well prepared." }), context)).status, 409);
  const scheduledAt = new Date(Date.now() + 60_000).toISOString();
  assert.equal((await POST(request({ action: "schedule", scheduledAt, location: "Campus" }), context)).status, 200);
  assert.equal((await POST(request({ action: "outcome", outcome: "passed", feedback: "Well prepared." }), context)).status, 200);
  assert.equal(application.interview.outcome, "passed");
  assert.equal(application.interview.feedback, "Well prepared.");
  assert.equal(notifications[1].user, "student-a");
});

test("a completed interview is retained when the owning employer schedules a new round", async () => {
  const first = { action: "schedule", scheduledAt: new Date(Date.now() + 60_000).toISOString(), location: "Campus" };
  const second = { action: "nextInterview", scheduledAt: new Date(Date.now() + 120_000).toISOString(), location: "Online" };
  assert.equal((await POST(request(second), context)).status, 409);
  assert.equal((await POST(request(first), context)).status, 200);
  assert.equal((await POST(request(second), context)).status, 409);
  assert.equal((await POST(request({ action: "outcome", outcome: "passed", feedback: "Good work" }), context)).status, 200);
  assert.equal((await POST(request(first), context)).status, 409);
  employer.company = "company-b";
  assert.equal((await POST(request(second), context)).status, 409);
  employer.company = "company-a";
  assert.equal((await POST(request(second), context)).status, 200);
  assert.equal(application.interviewHistory[0].feedback, "Good work");
  assert.equal(application.interview.location, "Online");
  assert.equal(application.interview.outcome, undefined);
});

test("withdrawal is owner-scoped and terminal", async () => {
  assert.equal((await POST(request({ action: "withdraw" }), context)).status, 200);
  assert.equal(application.status, "withdrawn");
  assert.equal((await POST(request({ action: "offer", letter: "Offer" }), context)).status, 409);
  assert.equal((await POST(request({ action: "withdraw" }), context)).status, 409);
});

test("withdrawing a pending offer records the offer response", async () => {
  assert.equal((await POST(request({ action: "offer", letter: "Offer terms" }), context)).status, 200);
  assert.equal((await POST(request({ action: "withdraw" }), context)).status, 200);
  assert.equal(application.offer.response, "withdrawn");
  assert.equal(application.status, "withdrawn");
});
