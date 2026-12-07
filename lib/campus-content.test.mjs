import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { createRequire, registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const nextAuthNext = pathToFileURL(createRequire(import.meta.url).resolve("next-auth/next")).href;
const mongoose = pathToFileURL(createRequire(import.meta.url).resolve("mongoose")).href;
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier === "next/server") return nextResolve("next/server.js", context);
  if (specifier === "next-auth/next") return nextResolve(nextAuthNext, context);
  if (specifier === "mongoose") return nextResolve(mongoose, context);
  if (specifier.startsWith("@/")) {
    let url = new URL(`../${specifier.slice(2)}.ts`, import.meta.url);
    if (!existsSync(fileURLToPath(url))) url = new URL(`../${specifier.slice(2)}/index.ts`, import.meta.url);
    return nextResolve(url.href, context);
  }
  return nextResolve(specifier, context);
} });
let session, active, query, projection, pipeline, rows, aggregationError;
const collection = {
  find: (filter, options) => {
    query = filter; projection = options.projection;
    const chain = { sort: () => chain, skip: () => chain, limit: () => chain, toArray: async () => rows };
    return chain;
  },
  aggregate: stages => { pipeline = stages; return { toArray: async () => { if (aggregationError) throw aggregationError; return rows; } }; },
};
mock.module(mongoose, { defaultExport: { connection: { collection: () => collection } } });
mock.module(nextAuthNext, { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./database/models/User.ts", import.meta.url).href, { defaultExport: { exists: async () => active } });
const content = await import("../app/api/campus-content/route.ts");
const sponsors = await import("../app/api/sponsorships/route.ts");
const request = path => new Request(`http://localhost${path}`);
beforeEach(() => { session = { user: { id: "user", studentId: "S1", role: "student" } }; active = true; query = null; projection = null; pipeline = null; rows = []; aggregationError = null; });

test("resource content requires an active student and excludes legacy opportunities", async () => {
  session = null; assert.equal((await content.GET(request("/api/campus-content?kind=resource"))).status, 401);
  session = { user: { id: "user", studentId: "S1", role: "student" } }; active = false;
  assert.equal((await content.GET(request("/api/campus-content?kind=resource"))).status, 403);
  active = true;
  const response = await content.GET(request("/api/campus-content?kind=resource"));
  assert.equal(response.status, 200); assert.equal(query.status, "published"); assert.equal(query.kind, "resource");
  assert.equal(projection.createdBy, undefined);
  assert.equal((await content.GET(request("/api/campus-content?kind=bursary"))).status, 400);
  assert.equal((await content.GET(request("/api/campus-content?kind=graduate"))).status, 400);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
});

test("resource searches escape regular expression syntax and reject invalid parameters", async () => {
  assert.equal((await content.GET(request("/api/campus-content?kind=resource&q=CS.*"))).status, 200);
  assert.equal(query.$or[0].courseCode.$regex, "CS\\.\\*");
  assert.equal((await content.GET(request("/api/campus-content?kind=sponsorship"))).status, 400);
  assert.equal((await content.GET(request("/api/campus-content?kind=graduate&q=CS"))).status, 400);
});

test("sponsorship queries require an active time window and approved company", async () => {
  assert.equal((await sponsors.GET(request("/api/sponsorships?placement=invalid"))).status, 400);
  const response = await sponsors.GET(request("/api/sponsorships?placement=wayfinding"));
  assert.equal(response.status, 200);
  assert.equal(pipeline[0].$match.status, "published");
  assert.equal(pipeline[0].$match.placement, "wayfinding");
  assert.ok(pipeline[0].$match.startsAt.$lte instanceof Date);
  assert.ok(pipeline[0].$match.endsAt.$gt instanceof Date);
  assert.deepEqual(pipeline[3].$match, { "company.verified": true });
  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("sponsorship database outages return a retryable service error", async t => {
  t.mock.method(console, "error", () => {});
  aggregationError = Object.assign(new Error("connection closed"), { name: "MongoServerSelectionError" });
  const response = await sponsors.GET(request("/api/sponsorships?placement=timetable"));
  const body = await response.json();
  assert.equal(response.status, 503);
  assert.equal(body.code, "DATABASE_UNAVAILABLE");
  assert.equal(body.retryable, true);
  assert.equal(response.headers.get("retry-after"), "5");
  assert.equal(body.sponsors, undefined);
});
