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
const studentId = "000000000000000000000001";
const alumniId = "000000000000000000000002";
const applicationId = "000000000000000000000003";
const referralId = "000000000000000000000004";
let session;
let verified;
let available;
let application;
let referral;
let employer;
let employerQueries;
mock.module(nextAuthNext, { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./employer-auth.ts", import.meta.url).href, { namedExports: { getActiveEmployer: async () => employer } });
mock.module(new URL("./database/models/User.ts", import.meta.url).href, { defaultExport: {
  findOne: () => ({ select() { return this; }, lean: async () => ({ _id: session.user.id, alumniVerified: verified }) }),
  exists: async () => available,
} });
mock.module(new URL("./database/models/AlumniProfile.ts", import.meta.url).href, { defaultExport: { exists: async () => available } });
mock.module(new URL("./phase2-models.ts", import.meta.url).href, { namedExports: {
  Company: { exists: async () => true },
  Application: { findOne: filter => ({
    select() { return this; }, populate() { return this; },
    lean: async () => application && (!filter.student || filter.student === application.student) &&
      (!filter.company || filter.company === application.company) &&
      (!filter.status || filter.status.$in.includes(application.status)) ? application : null,
  }) },
} });
mock.module(new URL("./database/models/AlumniReferral.ts", import.meta.url).href, { defaultExport: {
  create: async data => { referral = { _id: referralId, ...data, status: "pending" }; },
  findOne: filter => ({ select() { return this; }, lean: async () => referral && referral._id === filter._id && referral.alumni === filter.alumni && referral.status === filter.status ? referral : null }),
  updateOne: async (filter, update) => {
    const matches = referral && referral._id === filter._id && (!filter.alumni || referral.alumni === filter.alumni) &&
      (!filter.$or || filter.$or.some(entry => entry.student === referral.student || entry.alumni === referral.alumni)) &&
      (typeof filter.status === "string" ? filter.status === referral.status : filter.status.$in.includes(referral.status));
    if (matches) Object.assign(referral, update.$set);
    return { matchedCount: matches ? 1 : 0 };
  },
  find: () => {
    employerQueries++;
    return { select() { return this; }, populate() { return this; }, lean: async () => [{ alumni: { name: "Alumnus" }, recommendation: "Good work" }, { alumni: null }] };
  },
} });
const studentApi = await import("../app/api/alumni/referrals/route.ts");
const employerApi = await import("../app/api/alumni/referrals/employer/route.ts");
const post = body => studentApi.POST(new Request("http://localhost/api/alumni/referrals", { method: "POST", body: JSON.stringify(body) }));
const employerGet = () => employerApi.GET(new Request(`http://localhost/api/alumni/referrals/employer?applicationId=${applicationId}`));
beforeEach(() => {
  session = { user: { id: studentId, role: "student" } };
  verified = false; available = true;
  application = { _id: applicationId, student: studentId, company: "company-a", status: "applied", internship: { blindReview: true } };
  referral = null; employer = { company: "company-a" }; employerQueries = 0;
});

test("referrals require an owned application and opted-in verified alumnus; only that alumnus may share", async () => {
  available = false;
  assert.equal((await post({ action: "request", applicationId, alumniId })).status, 409);
  available = true;
  application.student = alumniId;
  assert.equal((await post({ action: "request", applicationId, alumniId })).status, 409);
  application.student = studentId;
  assert.equal((await post({ action: "request", applicationId, alumniId })).status, 200);
  assert.equal((await post({ action: "share", id: referralId, recommendation: "Recommendation" })).status, 403);
  session.user.id = alumniId; verified = true;
  assert.equal((await post({ action: "share", id: referralId, recommendation: "Recommendation" })).status, 200);
  assert.equal(referral.status, "shared");
  session.user.id = studentId; verified = false;
  assert.equal((await post({ action: "revoke", id: referralId })).status, 200);
  assert.equal(referral.recommendation, "");
  assert.equal(referral.status, "revoked");
});

test("employer referrals respect company ownership and anonymous initial review", async () => {
  assert.deepEqual((await (await employerGet()).json()).referrals, []);
  assert.equal(employerQueries, 0);
  application.status = "shortlisted";
  employer.company = "company-b";
  assert.equal((await employerGet()).status, 404);
  employer.company = "company-a";
  const data = await (await employerGet()).json();
  assert.equal(data.referrals.length, 1);
  assert.equal(data.referrals[0].alumni.name, "Alumnus");
});
