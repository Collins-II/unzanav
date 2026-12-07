import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { PortalError, portalRequest } from "./portal.ts";

beforeEach(() => {
  process.env.ADMIN_APP_URL = "http://localhost:3001/";
  process.env.STUDENT_APP_API_KEY = "test-admin-key";
});

test("admin requests use server-only credentials and preserve endpoint queries", async t => {
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url.href, "http://localhost:3001/api/integration/bookings?studentId=test-student");
    assert.equal(init.headers["x-student-app-key"], "test-admin-key");
    assert.equal(init.cache, "no-store");
    assert.equal(init.redirect, "error");
    assert.equal(init.method, "GET");
    return Response.json({ bookings: [] });
  });

  assert.deepEqual(await (await portalRequest("bookings", { query: { studentId: "test-student", omitted: undefined } })).json(), { bookings: [] });
});

test("admin credentials are never sent to insecure remote or malformed URLs", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json({}));
  for (const url of ["http://central.test", "https://user:password@central.test", "https://central.test?next=x"]) {
    process.env.ADMIN_APP_URL = url;
    await assert.rejects(portalRequest("programmes"), error => error instanceof PortalError && error.status === 503);
  }
  assert.equal(fetch.mock.callCount(), 0);
});

test("assessment writes preserve actions and student identity", async t => {
  const body = { action: "answer", studentId: "test-student", question: 0, option: 1 };
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url.pathname, "/api/integration/assessments");
    assert.equal(init.method, "POST");
    assert.deepEqual(JSON.parse(init.body), body);
    return Response.json({ assessments: [] });
  });
  assert.equal((await portalRequest("assessments", { method: "POST", body })).status, 200);
});

test("missing configuration and unreachable admin are explicit failures", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async () => { throw new Error("offline"); });
  t.mock.method(console, "error", () => {});
  delete process.env.STUDENT_APP_API_KEY;
  await assert.rejects(portalRequest("programmes"), error => error instanceof PortalError && error.status === 503);
  assert.equal(fetch.mock.callCount(), 0);
  process.env.STUDENT_APP_API_KEY = "test-admin-key";
  await assert.rejects(portalRequest("programmes"), error => error instanceof PortalError && error.status === 502);
});
