import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { createRequire, registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const nextAuthNext = pathToFileURL(createRequire(import.meta.url).resolve("next-auth/next")).href;
const mongoose = pathToFileURL(createRequire(import.meta.url).resolve("mongoose")).href;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/server") return nextResolve("next/server.js", context);
    if (specifier === "next-auth/next") return nextResolve(nextAuthNext, context);
    if (specifier === "mongoose") return nextResolve(mongoose, context);
    if (specifier.startsWith("@/")) {
      let url = new URL(`../${specifier.slice(2)}.ts`, import.meta.url);
      if (!existsSync(fileURLToPath(url))) url = new URL(`../${specifier.slice(2)}/index.ts`, import.meta.url);
      return nextResolve(url.href, context);
    }
    return nextResolve(specifier, context);
  },
});

let employer;
let application;
let filter;
let created;
let increment;
let transaction;
let records;
let modification;
let publicListing;
mock.module(mongoose, { defaultExport: { isValidObjectId: value => /^[a-f\d]{24}$/i.test(value), connection: { transaction: async fn => { transaction = {}; return fn(transaction); } } } });
mock.module(nextAuthNext, { namedExports: { getServerSession: async () => null } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./database/models/User.ts", import.meta.url).href, { defaultExport: {} });
mock.module(new URL("./employer-auth.ts", import.meta.url).href, { namedExports: { getActiveEmployer: async () => employer } });
mock.module(new URL("./phase2-models.ts", import.meta.url).href, {
  namedExports: { Application: {
    findById: () => ({ exec: async () => application }),
    findOneAndUpdate: (query, update) => ({ lean: async () => {
      if (query.company !== application.company || query.status !== application.status) return null;
      Object.assign(application, update.$set);
      if (update.$push) application.timeline.push(update.$push.timeline);
      application.saved = true;
      return application;
    } }),
    find: query => {
      filter = query;
      const chain = { populate: () => chain, sort: () => chain, skip: () => chain, limit: () => chain, lean: () => chain, exec: async () => records };
      return chain;
    },
    countDocuments: async () => 0,
  }, Internship: {
    create: async (data, options) => { created = { data, options }; return [{ _id: "listing" }]; },
    updateOne: async (query, update) => { modification = { query, update }; return { matchedCount: query.company === "company-a" ? 1 : 0 }; },
    findById: () => { const chain = { populate: () => chain, lean: () => chain, exec: async () => publicListing }; return chain; },
  },
  Company: { updateOne: async (...args) => { increment = args; return { matchedCount: 1 }; } } },
});

const detail = await import("../app/api/applications/[id]/route.ts");
const listing = await import("../app/api/recruit/applications/route.ts");
const internships = await import("../app/api/employer/internships/route.ts");
const internshipDetail = await import("../app/api/employer/internships/[id]/route.ts");
const legacyDetail = await import("../app/api/internships/[id]/route.ts");
const legacyRecruit = await import("../app/api/recruit/internships/route.ts");
const context = { params: Promise.resolve({ id: "application" }) };
const request = body => new Request("http://localhost/api/applications/application", {
  method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
});

beforeEach(() => {
  employer = { _id: "employer", company: "company-a" };
  application = { company: "company-a", status: "applied", timeline: [], save: async function () { this.saved = true; } };
  filter = undefined;
  created = undefined;
  increment = undefined;
  transaction = undefined;
  records = [];
  modification = undefined;
  publicListing = { status: "active", company: { verified: true } };
});

test("application listing is scoped to the employer company, not supplied company IDs", async () => {
  const response = await listing.GET(new Request("http://localhost/api/recruit/applications?companyId=company-b"));
  assert.equal(response.status, 200);
  assert.deepEqual(filter, { company: "company-a" });
  employer = null;
  assert.equal((await listing.GET(new Request("http://localhost/api/recruit/applications"))).status, 403);
});

test("anonymous initial reviews omit identity and application text", async () => {
  records = [
    { _id: "one", status: "applied", internship: { title: "Role", blindReview: true }, student: { name: "Private" }, coverLetter: "Personal information", resume: "private file", notes: "private note" },
    { _id: "two", status: "shortlisted", internship: { title: "Role", blindReview: true }, student: { name: "Visible" }, coverLetter: "Letter" },
  ];
  const response = await listing.GET(new Request("http://localhost/api/recruit/applications"));
  const result = await response.json();
  assert.equal(result.data[0].anonymous, true);
  assert.equal(result.data[0].student, undefined);
  assert.equal(result.data[0].coverLetter, undefined);
  assert.equal(result.data[0].resume, undefined);
  assert.equal(result.data[0].notes, undefined);
  assert.equal(result.data[1].student.name, "Visible");
});

test("only the assigned company can update an application", async () => {
  application.company = "company-b";
  assert.equal((await detail.PATCH(request({ status: "accepted" }), context)).status, 403);
  assert.equal(application.saved, undefined);
  application.company = "company-a";
  assert.equal((await detail.PATCH(request({ status: "shortlisted" }), context)).status, 200);
  assert.equal(application.reviewedBy, "employer");
  assert.equal(application.status, "shortlisted");
});

test("employers cannot withdraw or reinstate a withdrawn application", async () => {
  assert.equal((await detail.PATCH(request({ status: "withdrawn" }), context)).status, 400);
  application.status = "withdrawn";
  assert.equal((await detail.PATCH(request({ status: "accepted" }), context)).status, 409);
  assert.equal(application.saved, undefined);
});

test("posting uses the assigned company and one transaction for the listing and counter", async () => {
  const body = {
    title: "Intern", description: "A role", location: "Lusaka", industry: "Technology",
    duration: "3 months", remote: false, company: "company-b",
    applicationDeadline: new Date(Date.now() + 60_000).toISOString(),
    startDate: new Date(Date.now() + 120_000).toISOString(),
  };
  employer = null;
  assert.equal((await internships.POST(request(body))).status, 403);
  assert.equal(created, undefined);
  employer = { _id: "employer", company: "company-a" };
  assert.equal((await internships.POST(request(body))).status, 201);
  assert.equal(created.data[0].company, "company-a");
  assert.equal(created.data[0].status, "pending_review");
  assert.equal(created.data[0].reviewRevision, 1);
  assert.equal(created.options.session, transaction);
  assert.equal(increment[2].session, transaction);
  assert.deepEqual(increment[0], { _id: "company-a", verified: true });
});

test("listing edits and closure are limited to the assigned company", async () => {
  const listingId = "000000000000000000000003";
  const listingContext = { params: Promise.resolve({ id: listingId }) };
  employer.company = "company-b";
  assert.equal((await internshipDetail.PATCH(request({ action: "close" }), listingContext)).status, 409);
  employer.company = "company-a";
  assert.equal((await internshipDetail.PATCH(request({ action: "close" }), listingContext)).status, 200);
  assert.deepEqual(modification.query, { _id: listingId, company: "company-a", status: { $in: ["active", "pending_review", "rejected"] } });
  assert.equal(modification.update.$set.status, "closed");
  assert.equal(modification.update.$inc.reviewRevision, 1);
  const edit = {
    action: "edit", title: "Intern", description: "A role", location: "Lusaka", industry: "Technology",
    duration: "3 months", remote: false, blindReview: false,
    applicationDeadline: new Date(Date.now() + 60_000).toISOString(),
    startDate: new Date(Date.now() + 120_000).toISOString(),
  };
  assert.equal((await internshipDetail.PATCH(request(edit), listingContext)).status, 200);
  assert.equal(modification.update.$set.blindReview, undefined);
  assert.equal(modification.update.$set.status, "pending_review");
  assert.equal((await internshipDetail.PATCH(request({ ...edit, startDate: new Date(Date.now() - 60_000).toISOString() }), listingContext)).status, 400);
});

test("legacy endpoints cannot publish or expose unreviewed listings", async () => {
  const listingContext = { params: Promise.resolve({ id: "000000000000000000000003" }) };
  for (const status of ["pending_review", "rejected"]) {
    publicListing.status = status;
    assert.equal((await legacyDetail.GET(request({}), listingContext)).status, 404);
  }
  publicListing.status = "active";
  publicListing.company.verified = false;
  assert.equal((await legacyDetail.GET(request({}), listingContext)).status, 404);
  publicListing.company.verified = true;
  assert.equal((await legacyDetail.GET(request({}), listingContext)).status, 200);
  assert.equal((await legacyDetail.PUT()).status, 410);
  assert.equal((await legacyDetail.DELETE()).status, 410);
  const body = {
    title: "Intern", description: "A role", location: "Lusaka", industry: "Technology",
    duration: "3 months", remote: false,
    applicationDeadline: new Date(Date.now() + 60_000).toISOString(),
    startDate: new Date(Date.now() + 120_000).toISOString(),
  };
  assert.equal((await legacyRecruit.POST(request(body))).status, 201);
  assert.equal(created.data[0].status, "pending_review");
});
