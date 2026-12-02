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

let session, active, profile, record, connected, updates, recordQueries;
mock.module("next-auth", { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./database/models/User.ts", import.meta.url).href, { defaultExport: { exists: async () => active } });
mock.module(new URL("./phase2-models.ts", import.meta.url).href, { namedExports: {} });
mock.module(new URL("./database/models/SkillAttestation.ts", import.meta.url).href, { defaultExport: {
  find: () => ({ select: () => ({ populate: () => ({ sort: () => ({ limit: () => ({ lean: async () => [] }) }) }) }) }),
} });
mock.module(new URL("./phase1-models.ts", import.meta.url).href, { namedExports: {
  AcademicRecord: { findOne: query => {
    recordQueries.push(query);
    return { select: () => ({ lean: async () => record && record.studentId === query.studentId &&
      record.verificationDate instanceof Date && record.verificationDate <= query.verificationDate.$lte ? record : null }) };
  } },
  StudentProfessionalProfile: {
    findOne: () => ({ select: () => ({ lean: async () => profile }), lean: async () => profile }),
    updateOne: async (...args) => { updates.push(args); },
  },
  Connection: { exists: async () => connected },
} });

const settings = await import("../app/api/profile/imported-academic/route.ts");
const detail = await import("../app/api/students/[id]/route.ts");
const request = body => new Request("http://localhost/api/profile/imported-academic", {
  method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
});
const view = () => detail.GET(new Request("http://localhost/api/students/ST2"), { params: Promise.resolve({ id: "ST2" }) });

beforeEach(() => {
  session = { user: { id: "user1", role: "student", studentId: "ST1" } };
  active = true;
  profile = { studentId: "ST2", professionalProfile: { visibility: "public" }, academicInfo: { shareAcademicStanding: true } };
  record = { studentId: "ST2", cumulativeAverage: 4.25, verificationDate: new Date("2025-01-01"), verificationSource: "private" };
  connected = false;
  updates = [];
  recordQueries = [];
});

test("imported C.A stays private until separately shared and respects profile visibility", async () => {
  let response = await view();
  assert.equal((await response.json()).importedAcademic, null);
  assert.equal(recordQueries.length, 0);
  profile.academicInfo.shareImportedAcademic = true;
  response = await view();
  assert.deepEqual((await response.json()).importedAcademic, { cumulativeAverage: 4.25, verificationDate: "2025-01-01T00:00:00.000Z" });
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  profile.professionalProfile.visibility = "friends";
  assert.equal((await view()).status, 403);
  connected = true;
  assert.equal((await view()).status, 200);
  profile.professionalProfile.visibility = "private";
  assert.equal((await view()).status, 403);
  session.user.studentId = "ST2";
  profile.academicInfo.shareImportedAcademic = false;
  assert.equal((await (await view()).json()).importedAcademic.cumulativeAverage, 4.25);
});

test("students can view their valid import and explicitly grant or withdraw consent", async () => {
  record.studentId = "ST1";
  let response = await settings.GET();
  assert.deepEqual(await response.json(), {
    record: { cumulativeAverage: 4.25, verificationDate: "2025-01-01T00:00:00.000Z" }, sharing: false,
  });
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  for (const sharing of [true, false]) {
    response = await settings.PATCH(request({ sharing, studentId: "ST2" }));
    assert.equal(response.status, 200);
    assert.deepEqual(updates.at(-1), [
      { studentId: "ST1" }, { $set: { "academicInfo.shareImportedAcademic": sharing } },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true },
    ]);
  }
  assert.equal((await settings.PATCH(request({ sharing: "true" }))).status, 400);
  active = false;
  assert.equal((await settings.GET()).status, 401);
  assert.equal((await settings.PATCH(request({ sharing: true }))).status, 401);
});

test("missing, future and invalid records cannot be shared; withdrawal remains possible", async () => {
  record.studentId = "ST1";
  for (const value of [
    null,
    { ...record, verificationDate: new Date("2999-01-01") },
    { ...record, cumulativeAverage: 6 },
    { ...record, cumulativeAverage: NaN },
  ]) {
    record = value;
    assert.equal((await settings.PATCH(request({ sharing: true }))).status, 400);
    assert.equal((await (await settings.GET()).json()).record, null);
  }
  assert.equal((await settings.PATCH(request({ sharing: false }))).status, 200);
});
