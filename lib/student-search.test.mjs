import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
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

let filter, skip, limit, profiles;
mock.module("next-auth", { namedExports: { getServerSession: async () => ({ user: { studentId: "ME" } }) } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./phase1-models.ts", import.meta.url).href, { namedExports: { StudentProfessionalProfile: {
  find: query => {
    filter = query;
    const chain = {
      select: () => chain,
      sort: () => chain,
      skip: value => { skip = value; return chain; },
      limit: value => { limit = value; return chain; },
      lean: async () => profiles,
    };
    return chain;
  },
  countDocuments: async () => 25,
} } });

const { GET } = await import("../app/api/students/search/route.ts");
const invoke = query => GET(new Request(`http://localhost/api/students/search?${query}`));
beforeEach(() => {
  filter = undefined;
  profiles = [
    { studentId: "PRIVATE_ACADEMICS", academicInfo: { cumulativeAverage: 4, shareAcademicStanding: false } },
    { studentId: "SHARED_ACADEMICS", academicInfo: { cumulativeAverage: 3, shareAcademicStanding: true } },
  ];
});

test("directory searches student IDs and text literally, and matches embedded skill names case-insensitively", async () => {
  const response = await invoke(new URLSearchParams({ q: "2026.*", skills: " python, C++, , " }));
  assert.equal(response.status, 200);
  assert.equal(filter["professionalProfile.visibility"], "public");
  assert.equal(filter.$text, undefined);
  assert.deepEqual(filter.$or.map(part => Object.keys(part)[0]), ["studentId", "professionalProfile.headline", "professionalProfile.bio", "skills.name"]);
  assert.equal(filter.$or[0].studentId.$regex, "2026\\.\\*");
  assert.equal(filter.skills, undefined);
  const patterns = filter["skills.name"].$in;
  assert.equal(patterns[0].test("Python"), true);
  assert.equal(patterns[0].test("Python scripting"), false);
  assert.equal(patterns[1].test("C++"), true);
});

test("directory pagination stays zero-based and unshared academics are excluded", async () => {
  const response = await invoke("page=1&limit=12&academicStanding=GOOD");
  const data = await response.json();
  assert.equal(skip, 12);
  assert.equal(limit, 12);
  assert.equal(filter["academicInfo.shareAcademicStanding"], true);
  assert.equal(filter["academicInfo.academicStanding"], "GOOD");
  assert.deepEqual(data.pagination, { page: 1, limit: 12, total: 25, pages: 3 });
  assert.equal(data.profiles[0].academicInfo, undefined);
  assert.equal(data.profiles[1].academicInfo.cumulativeAverage, 3);
});

test("invalid pagination is rejected before querying profiles", async () => {
  for (const query of ["page=invalid", "page=1.5", "limit=NaN"]) {
    assert.equal((await invoke(query)).status, 400);
    assert.equal(filter, undefined);
  }
});
