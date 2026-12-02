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
let connection;
let connectionQuery;
let updates;
let attestationQuery;

mock.module("next-auth", { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./imported-academic.ts", import.meta.url).href, { namedExports: { getImportedAcademic: async () => null } });
mock.module(new URL("./phase2-models.ts", import.meta.url).href, { namedExports: {} });
mock.module(new URL("./database/models/SkillAttestation.ts", import.meta.url).href, { defaultExport: {
  find: filter => { attestationQuery = filter; return { select: () => ({ populate: () => ({ sort: () => ({ limit: () => ({ lean: async () => [] }) }) }) }) }; },
} });
mock.module(new URL("./phase1-models.ts", import.meta.url).href, {
  namedExports: {
    StudentProfessionalProfile: {
      findOne: () => ({ lean: async () => profile }),
      updateOne: async (...args) => { updates.push(args); },
    },
    Connection: {
      exists: async (query) => { connectionQuery = query; return connection; },
    },
  },
});

const { GET } = await import("../app/api/students/[id]/route.ts");
const invoke = (id = "STUDENT2") => GET(new Request(`http://localhost/api/students/${id}`), {
  params: Promise.resolve({ id }),
});

beforeEach(() => {
  session = { user: { studentId: "STUDENT1" } };
  profile = { studentId: "STUDENT2", professionalProfile: { visibility: "friends" } };
  connection = null;
  connectionQuery = undefined;
  updates = [];
  attestationQuery = undefined;
});

test("friends-only profiles require a connected relationship in either direction", async () => {
  assert.equal((await invoke()).status, 403);
  assert.deepEqual(connectionQuery, {
    status: "connected",
    $or: [
      { from: "STUDENT1", to: "STUDENT2" },
      { from: "STUDENT2", to: "STUDENT1" },
    ],
  });
  assert.equal(updates.length, 0);
  assert.equal(attestationQuery, undefined);

  connection = { _id: "connected" };
  const response = await invoke();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(updates.length, 1);
});

test("private or invalid visibility fails closed, while owners can see their profile", async () => {
  for (const visibility of ["private", undefined, "invalid"]) {
    profile.professionalProfile.visibility = visibility;
    assert.equal((await invoke()).status, 403);
    assert.equal(connectionQuery, undefined);
  }
  session.user.studentId = "STUDENT2";
  assert.equal((await invoke()).status, 200);
  assert.deepEqual(attestationQuery, { studentId: "STUDENT2", status: "approved" });
  assert.equal(updates.length, 0);
});

test("public profiles are accessible and unauthenticated requests are rejected", async () => {
  profile.professionalProfile.visibility = "public";
  profile.academicInfo = { cumulativeAverage: 4, shareAcademicStanding: true, useAcademicForMatching: true };
  const response = await invoke();
  assert.equal(response.status, 200);
  assert.equal((await response.json()).academicInfo.useAcademicForMatching, undefined);
  assert.equal(connectionQuery, undefined);
  session = null;
  assert.equal((await invoke()).status, 401);
});
