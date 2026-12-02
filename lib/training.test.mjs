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
const student = "000000000000000000000001";
const workshopId = "000000000000000000000002";
let session;
let employer;
let workshop;
let approved;
let lastFilter;
let created;
let publicWorkshops;
let population;
mock.module(nextAuthNext, { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./database/models/User.ts", import.meta.url).href, { defaultExport: { exists: async filter => filter._id === student ? { _id: student } : null } });
mock.module(new URL("./employer-auth.ts", import.meta.url).href, { namedExports: { getActiveEmployer: async () => employer } });
mock.module(new URL("./phase2-models.ts", import.meta.url).href, { namedExports: { Company: { exists: async () => approved } } });
mock.module(new URL("./database/models/Training.ts", import.meta.url).href, {
  defaultExport: {
    create: async data => { created = data; },
    findById: () => ({ select() { return this; }, lean: async () => workshop }),
    find: filter => {
      lastFilter = filter;
      const chain = { populate: value => { population = value; return chain; }, sort: () => chain, limit: () => chain, lean: async () => publicWorkshops };
      return chain;
    },
    updateOne: async (filter, update) => {
      lastFilter = filter;
      const matches = workshop._id === filter._id && (!filter.status || workshop.status === filter.status) &&
        (!filter.company || filter.company === workshop.company) &&
        (!filter.attendees?.$ne || !workshop.attendees.includes(filter.attendees.$ne)) &&
        (!filter.$expr || workshop.attendees.length < workshop.capacity) &&
        (typeof filter.attendees !== "string" || workshop.attendees.includes(filter.attendees)) &&
        (!filter.startsAt?.$lte || workshop.startsAt <= filter.startsAt.$lte) &&
        (!filter["certificates.user"] || !workshop.certificates.some(item => item.user === filter["certificates.user"].$ne));
      if (!matches) return { matchedCount: 0 };
      if (update.$addToSet) workshop.attendees.push(update.$addToSet.attendees);
      if (update.$pull) workshop.attendees = workshop.attendees.filter(id => id !== update.$pull.attendees);
      if (update.$set) Object.assign(workshop, update.$set);
      if (update.$push) workshop.certificates.push(update.$push.certificates);
      return { matchedCount: 1 };
    },
  },
});
const api = await import("../app/api/training/route.ts");
const request = body => new Request("http://localhost/api/training", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
});
beforeEach(() => {
  session = { user: { id: student, role: "student" } };
  employer = null;
  workshop = { _id: workshopId, company: "company-a", status: "open", capacity: 1, attendees: [], certificates: [] };
  approved = true; lastFilter = undefined; created = undefined;
  publicWorkshops = []; population = undefined;
});

test("enrollment is student-scoped, capacity-limited and rejects duplicates", async () => {
  assert.equal((await api.POST(request({ action: "enroll", id: workshopId }))).status, 200);
  assert.equal(lastFilter.attendees.$ne, student);
  assert.ok(lastFilter.$expr);
  assert.equal((await api.POST(request({ action: "enroll", id: workshopId }))).status, 409);
  workshop.status = "closed";
  assert.equal((await api.POST(request({ action: "leave", id: workshopId }))).status, 200);
  workshop.status = "open";
  workshop.attendees.push("someone-else");
  assert.equal((await api.POST(request({ action: "enroll", id: workshopId }))).status, 409);
  approved = false;
  assert.equal((await api.POST(request({ action: "enroll", id: workshopId }))).status, 409);
});

test("only the assigned employer can create or close training", async () => {
  const body = { action: "create", title: "Workshop", description: "Training", location: "Campus", startsAt: new Date(Date.now() + 60_000).toISOString(), capacity: 5 };
  assert.equal((await api.POST(request(body))).status, 403);
  employer = { company: "company-b" };
  assert.equal((await api.POST(request({ action: "close", id: workshopId }))).status, 409);
  assert.equal((await api.POST(request({ ...body, company: "company-a" }))).status, 200);
  assert.equal(created.company, "company-b");
});

test("student listings hide attendee identities and unapproved companies", async () => {
  publicWorkshops = [
    { _id: workshopId, company: { name: "Approved", verified: true }, attendees: [student, "someone-else"], certificates: [{ user: "someone-else" }, { user: student }], capacity: 10 },
    { _id: "other", company: null, attendees: [] },
    { _id: "unapproved", company: { name: "Unapproved", verified: false }, attendees: [], certificates: [] },
    { _id: "issued", company: { name: "Former partner", verified: false }, attendees: [student], certificates: [{ user: student }] },
  ];
  const response = await api.GET();
  const data = await response.json();
  assert.equal(data.workshops.length, 2);
  assert.equal(data.workshops[0].enrolled, true);
  assert.equal(data.workshops[0].attendeeCount, 2);
  assert.equal(data.workshops[0].attendees, undefined);
  assert.equal(data.workshops[0].certificates, undefined);
  assert.equal(data.workshops[0].certificateIssued, true);
  assert.equal(data.workshops[1]._id, "issued");
  assert.equal(population.select, "name verified");
  assert.equal(lastFilter.$or[0].status, "open");
  assert.ok(lastFilter.$or[0].startsAt.$gt instanceof Date);
  assert.deepEqual(lastFilter.$or[1], { attendees: student });
});

test("only the owning employer can issue one certificate to an enrolled attendee after the workshop starts", async () => {
  const body = { action: "issueCertificate", id: workshopId, studentId: student };
  workshop.attendees = [student];
  workshop.startsAt = new Date(Date.now() - 60_000);
  employer = { company: "company-b" };
  assert.equal((await api.POST(request(body))).status, 409);
  employer.company = "company-a";
  workshop.startsAt = new Date(Date.now() + 60_000);
  assert.equal((await api.POST(request(body))).status, 409);
  workshop.startsAt = new Date(Date.now() - 60_000);
  assert.equal((await api.POST(request({ ...body, studentId: workshopId }))).status, 409);
  assert.equal((await api.POST(request(body))).status, 200);
  assert.equal((await api.POST(request(body))).status, 409);
  assert.equal(workshop.certificates.length, 1);
});
