import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier === "next/server") return nextResolve("next/server.js", context);
  if (specifier.startsWith("@/")) {
    let url = new URL(`../${specifier.slice(2)}.ts`, import.meta.url);
    if (!existsSync(fileURLToPath(url))) url = new URL(`../${specifier.slice(2)}/index.ts`, import.meta.url);
    return nextResolve(url.href, context);
  }
  return nextResolve(specifier, context);
} });

let profile, awardError;
const query = value => ({ select: () => ({ lean: async () => value }), lean: async () => value });
mock.module(new URL("./database/index.ts", import.meta.url).href, {
  namedExports: { connectToDatabase: async () => {} },
});
mock.module(new URL("./database/models/User.ts", import.meta.url).href, {
  defaultExport: { findOne: () => query({ name: "Student", email: "student@example.test", year: "3" }) },
});
mock.module(new URL("./phase1-models.ts", import.meta.url).href, {
  namedExports: {
    StudentProfessionalProfile: {
      findOne: () => query(profile),
      updateOne: async () => { if (awardError) throw new Error("Milestone update failed"); },
    },
    AcademicRecord: {
      findOne: () => query({ cumulativeAverage: 4, courseRecords: [{ courseCode: "TEST", marks: 80 }] }),
    },
  },
});
mock.module(new URL("./student-session.ts", import.meta.url).href, {
  namedExports: { getStudentSession: async () => ({ id: "user", studentId: "123456" }) },
});

const client = await import("./internbridge.ts");
const route = await import("../app/api/applications/route.ts");
const request = () => new Request("http://localhost/api/applications", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ opportunityId: 7, coverLetter: "Hello" }),
});
const json = (body, status = 200) => Response.json(body, { status });
beforeEach(() => {
  process.env.INTERNBRIDGE_URL = "http://localhost:4000";
  process.env.INTERNBRIDGE_API_KEY = "test-key";
  profile = { academicInfo: { shareImportedAcademic: true }, skills: [] };
  awardError = false;
});

test("application succeeds with warnings when follow-up operations fail", async t => {
  awardError = true;
  const calls = [];
  t.mock.method(console, "error", () => {});
  t.mock.method(globalThis, "fetch", async (url, init) => {
    calls.push({ url, init });
    if (url.endsWith("/applications")) return json({ data: { id: 12, status: "applied" } }, 201);
    return json({ error: "Unavailable" }, 503);
  });
  const response = await route.POST(request());
  const result = await response.json();
  assert.equal(response.status, 201);
  assert.equal(result.data.id, 12);
  assert.deepEqual(result.warnings, ["performance_sync_failed", "achievement_update_failed"]);
  assert.equal(calls.length, 2);
  assert.equal(JSON.parse(calls[0].init.body).studentId, "123456");
});

test("application uses the InternBridge contract without sending unshared academic results", async t => {
  profile = { academicInfo: { shareImportedAcademic: false }, skills: [{ name: "Testing" }] };
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    calls.push({ url, init });
    return json({ data: { id: 12, status: "applied" } }, 201);
  });
  const response = await route.POST(request());
  const result = await response.json();
  assert.equal(response.status, 201);
  assert.deepEqual(result.warnings, []);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].init.headers.Authorization, "Bearer test-key");
  assert.equal(calls[0].init.redirect, "error");
  assert.deepEqual(JSON.parse(calls[0].init.body), {
    opportunityId: 7, studentId: "123456",
    student: {
      name: "Student", email: "student@example.test", university: "University of Zambia",
      major: null, gpa: null, graduationYear: null, level: "Year 3", skills: ["Testing"], bio: null,
    },
    coverNote: "Hello",
  });

});

test("InternBridge credentials are not sent over remote HTTP", async t => {
  process.env.INTERNBRIDGE_URL = "http://remote.example";
  const fetch = t.mock.method(globalThis, "fetch", async () => json({}));
  await assert.rejects(client.listOpportunities({ page: 1, limit: 20 }), error =>
    error instanceof client.IbError && error.status === 503);
  assert.equal(fetch.mock.callCount(), 0);
});

test("failed application response does not trigger follow-up writes", async t => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => { calls++; return json({ error: "Already applied" }, 409); });
  const response = await route.POST(request());
  assert.equal(response.status, 409);
  assert.equal((await response.json()).error, "Already applied");
  assert.equal(calls, 1);
});

test("ambiguous application failure directs students to check before retrying", async t => {
  t.mock.method(console, "error", () => {});
  t.mock.method(globalThis, "fetch", async () => { throw new Error("timeout"); });
  const response = await route.POST(request());
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /Check My applications before trying again/);
});

test("profile sync returns the rating after performance is synced", async t => {
  t.mock.method(globalThis, "fetch", async url => url.endsWith("/performance")
    ? json({ data: { rating: 4.5 } }, 201)
    : json({ data: { rating: 3 } }));
  const result = await client.syncStudent("user", "123456");
  assert.equal(result.rating, 4.5);
  assert.equal(result.records, 1);
});

test("malformed successful upstream responses surface as service errors", async t => {
  t.mock.method(console, "error", () => {});
  t.mock.method(globalThis, "fetch", async () => json({ data: null, meta: { total: 0 } }));
  await assert.rejects(client.listOpportunities({ page: 1, limit: 20 }), error =>
    error instanceof client.IbError && error.status === 502);
});

test("upstream authentication and server failures are logged without exposing the response", async t => {
  const logs = [];
  t.mock.method(console, "error", (...args) => logs.push(args.join(" ")));
  let status = 401;
  t.mock.method(globalThis, "fetch", async () => json({ error: "private upstream detail" }, status));
  for (status of [401, 503]) {
    await assert.rejects(client.listOpportunities({ page: 1, limit: 20 }), error =>
      error instanceof client.IbError && error.status === 502 && error.message === "The opportunities service is unavailable.");
  }
  assert.deepEqual(logs, ["InternBridge returned HTTP 401 for GET.", "InternBridge returned HTTP 503 for GET."]);
});

test("application listing preserves ISO timestamps from InternBridge", async t => {
  t.mock.method(globalThis, "fetch", async url => {
    assert.match(url, /studentId=123456$/);
    return json({ data: [{ id: 12, status: "applied", createdAt: "2026-12-07T07:00:00.000Z", opportunityId: 7, title: "Role", company: "Company" }] });
  });
  const response = await route.GET();
  assert.equal(response.status, 200);
  assert.equal((await response.json()).data[0].createdAt, "2026-12-07T07:00:00.000Z");
});
