import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      let url = new URL(`../${specifier.slice(2)}.ts`, import.meta.url);
      if (!existsSync(fileURLToPath(url))) url = new URL(`../${specifier.slice(2)}/index.ts`, import.meta.url);
      return nextResolve(url.href, context);
    }
    return nextResolve(specifier, context);
  },
});

let profile, internships, query, selected, academicRecord, academicQuery;
mock.module("next-auth/next", { namedExports: { getServerSession: async () => ({ user: { id: "user", studentId: "STUDENT1", role: "student" } }) } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./database/models/User.ts", import.meta.url).href, { defaultExport: { exists: async () => true } });
mock.module(new URL("./phase1-models.ts", import.meta.url).href, { namedExports: {
  StudentProfessionalProfile: { findOne: () => ({ select: fields => { selected = fields; return { lean: async () => profile }; } }) },
  AcademicRecord: { findOne: filter => { academicQuery = filter; return { select: () => ({ lean: async () => academicRecord }) }; } },
} });
mock.module(new URL("./phase2-models.ts", import.meta.url).href, { namedExports: {
  Company: { find: () => ({ select: () => ({ lean: async () => [{ _id: "approved" }] }) }) },
  Internship: { find: filter => { query = filter; return { select: () => ({ populate: () => ({ sort: () => ({ limit: () => ({ lean: async () => internships }) }) }) }) }; } },
} });
const { matchRequiredSkills } = await import("./skill-matching.ts");
const { GET } = await import("../app/api/recommendations/internships/route.ts");
beforeEach(() => {
  profile = { skills: [{ name: " JavaScript " }] };
  internships = [
    { title: "No match", requiredSkills: ["Python"] },
    { title: "Partial", requiredSkills: ["JavaScript", "SQL"] },
    { title: "Exact", requiredSkills: ["javascript"] },
    { title: "No requirements", requiredSkills: [] },
  ];
  query = null; selected = null; academicRecord = null; academicQuery = null;
});

test("matching is case-insensitive, ignores duplicates and does not invent a score without requirements", () => {
  assert.deepEqual(matchRequiredSkills(["JavaScript"], ["javascript", "JavaScript", " SQL "]), { matched: ["javascript"], requiredCount: 2, score: 0.5 });
  assert.equal(matchRequiredSkills(["Python"], []).score, 0);
});

test("recommendations use only skills and current listings from approved companies", async () => {
  const response = await GET();
  const data = await response.json();
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(selected, "skills.name academicInfo.useAcademicForMatching");
  assert.equal(academicQuery, null);
  assert.equal(query.status, "active");
  assert.deepEqual(query.company, { $in: ["approved"] });
  assert.deepEqual(data.recommendations.map(item => item.internship.title), ["Exact", "Partial"]);
});

test("academic data is read only after separate consent and only verified records influence ties", async () => {
  profile.academicInfo = { useAcademicForMatching: true };
  academicRecord = { cumulativeAverage: 3.5 };
  internships = [
    { title: "Below minimum", requiredSkills: ["JavaScript"], minimumCumulativeAverage: 4 },
    { title: "Meets minimum", requiredSkills: ["JavaScript"], minimumCumulativeAverage: 3 },
  ];
  const data = await (await GET()).json();
  assert.equal(academicQuery.studentId, "STUDENT1");
  assert.equal(academicQuery.verificationDate.$type, "date");
  assert.deepEqual(data.recommendations.map(item => item.academicMatch), ["meets", "below"]);
  assert.equal(JSON.stringify(data).includes("3.5"), false);
  academicRecord = null;
  const unavailable = await (await GET()).json();
  assert.equal(unavailable.academicAvailable, false);
  assert.equal(unavailable.recommendations[0].academicMatch, "unavailable");
});

test("students without skills get guidance rather than fabricated recommendations", async () => {
  profile = { skills: [] };
  const data = await (await GET()).json();
  assert.equal(data.hasSkills, false);
  assert.deepEqual(data.recommendations, []);
  assert.equal(query, null);
});
