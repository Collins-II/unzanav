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

const transactionSession = {};
let endorsements, updated, transactionCount, awardUpdate, savedProfile;
mock.module("mongoose", { defaultExport: { connection: {
  transaction: async callback => { transactionCount++; return callback(transactionSession); },
} } });
mock.module("next-auth", { namedExports: { getServerSession: async () => ({ user: { studentId: "STUDENT1" } }) } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./phase1-models.ts", import.meta.url).href, { namedExports: {
  Endorsement: {
    find: query => {
      assert.deepEqual(query, { to: "STUDENT1" });
      return { select: () => ({ session: session => {
        assert.equal(session, transactionSession);
        return { lean: async () => endorsements };
      } }) };
    },
  },
  StudentProfessionalProfile: {
    findOne: () => ({ select: () => ({ session: () => ({ lean: async () => ({ skills: [] }) }) }) }),
    findOneAndUpdate: (query, data, options) => {
      if (data.$addToSet) {
        awardUpdate = { query, data, options };
        return { lean: async () => ({ ...savedProfile, awards: ["profile_complete"] }) };
      }
      updated = { query, data, options };
      return { lean: async () => savedProfile ?? data };
    },
  },
} });

const { PUT } = await import("../app/api/profile/route.ts");
const invoke = body => PUT(new Request("http://localhost/api/profile", {
  method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
}));

beforeEach(() => {
  endorsements = [{ skillName: "JavaScript", from: "STUDENT2" }, { skillName: "Other", from: "STUDENT3" }];
  updated = null;
  transactionCount = 0;
  awardUpdate = null;
  savedProfile = null;
});

test("profile completion awards the milestone in the same transaction", async () => {
  savedProfile = { professionalProfile: { headline: "Developer", bio: "About me" }, skills: [{ name: "JavaScript" }] };
  const response = await invoke({ skills: [{ name: "JavaScript" }] });
  assert.equal(response.status, 200);
  assert.deepEqual(awardUpdate.data, { $addToSet: { awards: "profile_complete" } });
  assert.equal(awardUpdate.options.session, transactionSession);
  assert.deepEqual((await response.json()).awards, ["profile_complete"]);
});

test("skill edits reconstruct endorsement data and ignore forged counts", async () => {
  const response = await invoke({ skills: [{ name: " JavaScript ", endorsements: 999, endorsedBy: ["fake"] }, { name: "Other" }] });
  assert.equal(response.status, 200);
  assert.equal(transactionCount, 1);
  assert.equal(updated.options.session, transactionSession);
  assert.deepEqual(updated.data.skills, [
    { name: "JavaScript", endorsements: 1, endorsedBy: ["STUDENT2"], addedDate: undefined },
    { name: "Other", endorsements: 1, endorsedBy: ["STUDENT3"], addedDate: undefined },
  ]);
  assert.equal(updated.data["statistics.endorsementsReceived"], 2);
});

test("skill edits reject duplicates and malformed names", async () => {
  for (const skills of [[{ name: "JavaScript" }, { name: " JavaScript " }], [{ name: "" }], ["JavaScript"]]) {
    assert.equal((await invoke({ skills })).status, 400);
    assert.equal(updated, null);
    assert.equal(transactionCount, 0);
  }
});
