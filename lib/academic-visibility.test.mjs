import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/server") return nextResolve("next/server.js", context);
    if (specifier.startsWith("@/")) {
      let url = new URL(`../${specifier.slice(2)}.ts`, import.meta.url);
      if (!existsSync(fileURLToPath(url))) url = new URL(`../${specifier.slice(2)}/index.ts`, import.meta.url);
      return nextResolve(url.href, context);
    }
    return nextResolve(specifier, context);
  },
});

let session;
let profile;
let profiles;
let calls;

mock.module("next-auth", { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./imported-academic.ts", import.meta.url).href, { namedExports: { getImportedAcademic: async () => null } });
mock.module(new URL("./phase2-models.ts", import.meta.url).href, { namedExports: {} });
mock.module(new URL("./database/models/SkillAttestation.ts", import.meta.url).href, { defaultExport: {
  find: () => ({ select: () => ({ populate: () => ({ sort: () => ({ limit: () => ({ lean: async () => [] }) }) }) }) }),
} });
mock.module(new URL("./phase1-models.ts", import.meta.url).href, {
  namedExports: {
    StudentProfessionalProfile: {
      findOne: (filter) => {
        calls.findOne = filter;
        return { lean: async () => profile };
      },
      updateOne: async (...args) => { calls.updates.push(args); },
      find: (filter) => {
        calls.filter = filter;
        const query = {
          select: (projection) => { calls.projection = projection; return query; },
          sort: () => query,
          skip: () => query,
          limit: () => query,
          lean: async () => profiles,
        };
        return query;
      },
      countDocuments: async (filter) => { calls.count = filter; return 2; },
    },
    Connection: { exists: async () => true },
  },
});

const detail = await import("../app/api/students/[id]/route.ts");
const search = await import("../app/api/students/search/route.ts");
const leaderboard = await import("../app/api/leaderboards/route.ts");
const settings = await import("../app/api/profile/academic-visibility/route.ts");
const request = (path, method = "GET", body) => new Request(`http://localhost${path}`, {
  method,
  ...(body === undefined ? {} : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
});
const detailContext = { params: Promise.resolve({ id: "STUDENT2" }) };

beforeEach(() => {
  session = { user: { studentId: "STUDENT1" } };
  profile = {
    studentId: "STUDENT2",
    professionalProfile: { visibility: "public" },
    academicInfo: { cumulativeAverage: 3.5, academicStanding: "GOOD" },
  };
  profiles = [profile];
  calls = { updates: [] };
});

test("academic visibility is changed only for the authenticated student and requires a boolean", async () => {
  for (const value of ["true", null, 1]) {
    assert.equal((await settings.PATCH(request("/api/profile/academic-visibility", "PATCH", { shareAcademicStanding: value }))).status, 400);
  }
  assert.equal(calls.updates.length, 0);
  for (const value of [true, false]) {
    const response = await settings.PATCH(request("/api/profile/academic-visibility", "PATCH", {
      studentId: "STUDENT2", shareAcademicStanding: value, cumulativeAverage: 5,
    }));
    assert.equal(response.status, 200);
    assert.deepEqual(calls.updates.at(-1), [
      { studentId: "STUDENT1" },
      { $set: { "academicInfo.shareAcademicStanding": value } },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true },
    ]);
  }
  session = null;
  assert.equal((await settings.PATCH(request("/api/profile/academic-visibility", "PATCH", { shareAcademicStanding: true }))).status, 401);
});

test("profile detail shares academic data only with consent or the owner", async () => {
  let response = await detail.GET(request("/api/students/STUDENT2"), detailContext);
  assert.equal((await response.json()).academicInfo, undefined);
  profile.academicInfo.shareAcademicStanding = true;
  response = await detail.GET(request("/api/students/STUDENT2"), detailContext);
  assert.equal((await response.json()).academicInfo.cumulativeAverage, 3.5);
  profile.academicInfo.shareAcademicStanding = false;
  session.user.studentId = "STUDENT2";
  response = await detail.GET(request("/api/students/STUDENT2"), detailContext);
  assert.equal((await response.json()).academicInfo.cumulativeAverage, 3.5);
});

test("directory hides nonconsenting data and standing filters require consent", async () => {
  profiles = [profile, { ...profile, studentId: "STUDENT3", academicInfo: { ...profile.academicInfo, shareAcademicStanding: true } }];
  const response = await search.GET(request("/api/students/search?academicStanding=GOOD"));
  const body = await response.json();
  assert.equal(calls.filter["academicInfo.shareAcademicStanding"], true);
  assert.equal(body.profiles[0].academicInfo, undefined);
  assert.equal(body.profiles[1].academicInfo.cumulativeAverage, 3.5);
});

test("academic leaderboard requires consent, while other leaderboards never expose grades", async () => {
  profile = null;
  let response = await leaderboard.GET(request("/api/leaderboards?type=cumulative_average"));
  assert.equal(calls.filter["academicInfo.shareAcademicStanding"], true);
  assert.equal((await response.json()).currentUserRank, null);

  profile = { statistics: { connectionsCount: 4 } };
  response = await leaderboard.GET(request("/api/leaderboards?type=connections"));
  assert.equal(calls.filter["academicInfo.shareAcademicStanding"], undefined);
  assert.equal(calls.projection["academicInfo.cumulativeAverage"], undefined);
  assert.equal(calls.count["statistics.connectionsCount"].$gt, 4);
  assert.equal((await response.json()).currentUserRank, 3);
});
