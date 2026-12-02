import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { createRequire, registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { existsSync } from "node:fs";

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

const userId = "000000000000000000000001";
const internshipId = "000000000000000000000002";
let session;
let internship;
let existing;
let saveError;
let detail;
let calls;
let list;
let matched;
let transaction;
let companyApproved;

mock.module(nextAuthNext, { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./database/models/User.ts", import.meta.url).href, { defaultExport: {} });
mock.module(new URL("./phase1-models.ts", import.meta.url).href, { namedExports: {
  StudentProfessionalProfile: { updateOne: async (...args) => { calls.award = args; } },
} });

class Application {
  constructor(data) {
    Object.assign(this, data);
    calls.created = data;
  }
  async save() { if (saveError) throw saveError; }
  static findOne(filter) { calls.existingFilter = filter; return { session() { return this; }, exec: async () => existing }; }
  static find(filter) {
    calls.listFilter = filter;
    const query = {
      select: (selection) => { calls.selection = selection; return query; },
      populate: () => query,
      sort: () => query,
      skip: () => query,
      limit: () => query,
      lean: () => query,
      exec: async () => list,
    };
    return query;
  }
  static countDocuments() { return 0; }
  static findById() {
    const query = { populate: () => query, lean: () => query, exec: async () => detail };
    return query;
  }
}

mock.module(new URL("./phase2-models.ts", import.meta.url).href, {
  namedExports: {
    Application,
    Internship: {
      findById: () => ({ session() { return this; }, exec: async () => internship }),
      updateOne: async (...args) => { calls.increment = args; return { matchedCount: matched }; },
    },
    Company: { updateOne: async (...args) => { calls.companyUpdate = args; return { matchedCount: companyApproved ? 1 : 0 }; } },
  },
});

const api = await import("../app/api/applications/route.ts");
const detailApi = await import("../app/api/applications/[id]/route.ts");
const { default: mongoose } = await import("mongoose");
mock.method(mongoose.connection, "transaction", async fn => { transaction = {}; return fn(transaction); });
const request = (method, body) => new Request("http://localhost/api/applications", {
  method,
  ...(body === undefined ? {} : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
});

beforeEach(() => {
  session = { user: { id: userId, role: "student", studentId: "STUDENT1" } };
  internship = { _id: internshipId, status: "active", company: "company", applicationDeadline: new Date(Date.now() + 60000) };
  existing = null;
  saveError = null;
  detail = { student: { _id: userId }, notes: "private", timeline: [{ status: "reviewing", date: new Date(), note: "private" }] };
  calls = {};
  list = [];
  matched = 1;
  companyApproved = true;
});

test("applications use the session identity and increment the listing atomically", async () => {
  const response = await api.POST(request("POST", { internshipId, student: "someone-else", coverLetter: "Interested" }));
  assert.equal(response.status, 201);
  assert.equal(calls.created.student, userId);
  assert.equal(calls.created.company, "company");
  assert.equal(calls.increment[0]._id, internshipId);
  assert.equal(calls.increment[0].status, "active");
  assert.ok(calls.increment[0].applicationDeadline.$gt instanceof Date);
  assert.deepEqual(calls.increment[1], { $inc: { applicationsCount: 1 } });
  assert.equal(calls.increment[2].session, transaction);
  assert.deepEqual(calls.companyUpdate[0], { _id: "company", verified: true });
  assert.equal(calls.companyUpdate[2].session, transaction);
  assert.deepEqual(calls.award[1], { $addToSet: { awards: "first_application" } });
  assert.equal(calls.award[2].session, transaction);
});

test("invalid, expired and duplicate applications do not create an application", async () => {
  assert.equal((await api.POST(request("POST", { internshipId: "bad" }))).status, 400);
  internship.applicationDeadline = new Date(Date.now() - 1);
  assert.equal((await api.POST(request("POST", { internshipId }))).status, 409);
  internship.applicationDeadline = new Date(Date.now() + 60000);
  existing = {};
  assert.equal((await api.POST(request("POST", { internshipId }))).status, 409);
  assert.equal(calls.created, undefined);
  existing = null;
  saveError = { code: 11000 };
  assert.equal((await api.POST(request("POST", { internshipId }))).status, 409);
  assert.equal(calls.increment, undefined);
  saveError = null;
  matched = 0;
  assert.equal((await api.POST(request("POST", { internshipId }))).status, 409);
  matched = 1;
  companyApproved = false;
  assert.equal((await api.POST(request("POST", { internshipId }))).status, 409);
});

test("application list and details are private to the student", async () => {
  list = [{ timeline: [{ status: "reviewing", date: new Date(), note: "private" }] }];
  const listResponse = await api.GET(request("GET"));
  assert.equal(listResponse.status, 200);
  assert.equal((await listResponse.json()).data[0].timeline[0].note, undefined);
  assert.deepEqual(calls.listFilter, { student: userId });
  assert.equal(calls.selection, "-notes -timeline.note");
  const context = { params: Promise.resolve({ id: "application" }) };
  const response = await detailApi.GET(request("GET"), context);
  const body = await response.json();
  assert.equal(body.data.notes, undefined);
  assert.equal(body.data.timeline[0].note, undefined);
  detail.student._id = "someone-else";
  assert.equal((await detailApi.GET(request("GET"), context)).status, 403);
  session = null;
  assert.equal((await api.POST(request("POST", { internshipId }))).status, 401);
});
