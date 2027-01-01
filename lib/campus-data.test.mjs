import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { registerHooks } from "node:module";
import mongoose from "mongoose";

registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier === "next/server") return nextResolve("next/server.js", context);
  if (specifier === "@/lib/database") return nextResolve(new URL("./database/index.ts", import.meta.url).href, context);
  if (specifier.startsWith("@/")) return nextResolve(new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, context);
  return nextResolve(specifier, context);
} });

let session, active, failure, queries;
const studentId = new mongoose.Types.ObjectId("000000000000000000000001");
mock.module("next-auth", { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: {
  connectToDatabase: async () => { if (failure) throw failure; },
} });

await import("./admin-campus-data.ts");
const campus = await import("../app/api/campus-data/route.ts");
const personal = await import("../app/api/personal-timetable/route.ts");
const programmes = await import("../app/api/programmes/route.ts");
const User = (await import("./database/models/User.ts")).default;
const Programme = (await import("./database/models/Programme.ts")).default;

function query(name, result, filter) {
  const record = { filter, select: [], populate: [], sort: null };
  queries[name] = record;
  return {
    select(value) { record.select.push(value); return this; },
    populate(value) { record.populate.push(value); return this; },
    sort(value) { record.sort = value; return this; },
    limit(value) { record.limit = value; return this; },
    async lean() { return result; },
  };
}

beforeEach(() => {
  session = { user: { id: String(studentId), studentId: "s123", role: "student" } };
  active = true;
  failure = null;
  queries = {};
  mock.method(User, "findOne", filter => query("student", active ? { _id: studentId } : null, filter));
  mock.method(Programme, "find", filter => query("programmes", [{ code: "BSC" }], filter));
  mock.method(mongoose.models.StudentCampusTimetable, "find", filter => query("timetable", [{ course: { code: "MAT" } }], filter));
  mock.method(mongoose.models.StudentCampusAnnouncement, "find", filter => query("announcements", [], filter));
  mock.method(mongoose.models.StudentCampusDepartment, "find", filter => query("departments", [], filter));
  mock.method(mongoose.models.StudentCampusEvent, "find", filter => query("events", [{ _id: "event-1", title: "Orientation" }], filter));
});

test("catalogue and published campus data load without the admin service", async t => {
  t.after(() => mock.restoreAll());
  const catalogue = await programmes.GET();
  assert.deepEqual(await catalogue.json(), { programmes: [{ code: "BSC" }] });
  assert.equal(queries.programmes.populate[0].path, "department");
  const response = await campus.GET();
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).timetable, [{ course: { code: "MAT" } }]);
  assert.deepEqual(queries.timetable.filter, { status: "published" });
  assert.deepEqual(queries.announcements.filter, { status: "published" });
  assert.equal(response.headers.get("cache-control"), "private, no-store");
});

test("personal timetable is restricted to the active session student", async t => {
  t.after(() => mock.restoreAll());
  const response = await personal.GET();
  assert.equal(response.status, 200);
  assert.deepEqual(queries.student.filter, { studentId: "S123", role: "student", status: "active" });
  assert.deepEqual(queries.timetable.filter, { status: "published", studentIds: studentId });
  assert.equal(mongoose.models.StudentCampusTimetable.schema.path("studentIds").options.select, false);
  assert.deepEqual(queries.timetable.populate.map(item => item.path), ["department", "course", "room"]);
  active = false;
  assert.equal((await personal.GET()).status, 404);
  session = null;
  assert.equal((await personal.GET()).status, 401);
});

test("upcoming events expose only published future central events", async () => {
  const data = await import("./admin-campus-data.ts");
  const rows = await data.upcomingCampusEvents();
  assert.deepEqual(rows, [{ _id: "event-1", title: "Orientation" }]);
  assert.equal(queries.events.filter.status, "published");
  assert.ok(queries.events.filter.endTime.$gt instanceof Date);
  assert.deepEqual(queries.events.sort, { startTime: 1 });
  assert.equal(queries.events.limit, 100);
});

test("database failures are explicit rather than empty campus data", async t => {
  t.after(() => mock.restoreAll());
  t.mock.method(console, "error", () => {});
  failure = Object.assign(new Error("offline"), { name: "MongoNetworkError" });
  const response = await campus.GET();
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, "DATABASE_UNAVAILABLE");
  assert.equal(response.headers.get("cache-control"), "private, no-store");
});
