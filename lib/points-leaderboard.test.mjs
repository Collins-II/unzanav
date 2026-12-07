import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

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
let current = { awards: ["profile_complete", "profile_complete", "unknown"] }, pipeline, sortedBy;
let rows = [];
mock.module("next-auth", { namedExports: { getServerSession: async () => ({ user: { studentId: "ME" } }) } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./phase1-models.ts", import.meta.url).href, { namedExports: { StudentProfessionalProfile: {
  findOne: () => ({ select: () => ({ lean: async () => current }), lean: async () => current }),
  find: () => ({ select: () => ({ sort: sort => {
    sortedBy = sort;
    return { limit: () => ({ lean: async () => rows }) };
  } }) }),
  countDocuments: async () => 2,
  aggregate: async stages => {
    pipeline = stages;
    return [{ leaderboard: [{ studentId: "A", points: 40 }, { studentId: "B", points: 40 }, { studentId: "ME", points: 20 }], above: [{ count: 2 }] }];
  },
} } });
const { GET } = await import("../app/api/leaderboards/route.ts");

test("points leaderboard includes public profiles only, ignores unknown awards and shares tied ranks", async () => {
  const response = await GET(new Request("http://localhost/api/leaderboards?type=points"));
  const result = await response.json();
  assert.equal(response.status, 200);
  assert.equal(pipeline[0].$match["professionalProfile.visibility"], "public");
  assert.equal(pipeline[1].$project["academicInfo.cumulativeAverage"], undefined);
  assert.equal(pipeline[3].$facet.above[0].$match.points.$gt, 20);
  assert.deepEqual(result.leaderboard.map(student => student.rank), [1, 1, 3]);
  assert.equal(result.currentUserRank, 3);
  current = null;
  assert.equal((await (await GET(new Request("http://localhost/api/leaderboards?type=points"))).json()).currentUserRank, null);
});

test("academic, connection and endorsement leaderboards share tied ranks consistently with the current user", async () => {
  rows = [
    { studentId: "A", academicInfo: { cumulativeAverage: 4 }, statistics: { connectionsCount: 4, endorsementsReceived: 4 } },
    { studentId: "B", academicInfo: { cumulativeAverage: 4 }, statistics: { connectionsCount: 4, endorsementsReceived: 4 } },
    { studentId: "ME", academicInfo: { cumulativeAverage: 3 }, statistics: { connectionsCount: 3, endorsementsReceived: 3 } },
  ];
  current = rows[2];
  for (const [type, field] of [["cumulative_average", "academicInfo.cumulativeAverage"], ["connections", "statistics.connectionsCount"], ["endorsements", "statistics.endorsementsReceived"]]) {
    const response = await GET(new Request(`http://localhost/api/leaderboards?type=${type}`));
    const data = await response.json();
    assert.equal(response.status, 200);
    assert.deepEqual(sortedBy, { [field]: -1, studentId: 1 });
    assert.deepEqual(data.leaderboard.map(student => student.rank), [1, 1, 3]);
    assert.equal(data.currentUserRank, 3);
  }
});
