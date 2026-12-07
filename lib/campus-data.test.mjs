import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { registerHooks } from "node:module";

registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier === "next/server") return nextResolve("next/server.js", context);
  if (specifier.startsWith("@/")) return nextResolve(new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, context);
  return nextResolve(specifier, context);
} });
let response, failure;
class PortalError extends Error {}
mock.module("next-auth", { namedExports: { getServerSession: async () => ({ user: { id: "student" } }) } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./portal.ts", import.meta.url).href, { namedExports: {
  getPortalConfig: () => ({}), PortalError,
  portalRequest: async () => { if (failure) throw failure; return response; },
} });
const { GET } = await import("../app/api/campus-data/route.ts");
beforeEach(() => {
  failure = null;
  response = Response.json({ timetable: [], announcements: [], departments: [] });
});
const request = () => new Request("http://localhost/api/campus-data");

test("campus data preserves successful admin responses", async () => {
  const result = await GET(request());
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), { timetable: [], announcements: [], departments: [] });
});

test("campus upstream outages remain explicit retryable failures", async t => {
  t.mock.method(console, "error", () => {});
  for (const error of [null, new PortalError("Central admin is temporarily unavailable.")]) {
    response = new Response("upstream unavailable", { status: 500 });
    failure = error;
    const result = await GET(request());
    assert.equal(result.status, 503);
    assert.equal(result.headers.get("retry-after"), "5");
    const body = await result.json();
    assert.equal(body.retryable, true);
    assert.equal(body.timetable, undefined);
  }
});
