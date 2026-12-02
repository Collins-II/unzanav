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
let session, update;
mock.module("next-auth", { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./database/models/User.ts", import.meta.url).href, { defaultExport: { exists: async () => true } });
mock.module(new URL("./phase1-models.ts", import.meta.url).href, { namedExports: {
  StudentProfessionalProfile: { updateOne: async (filter, changes) => { update = { filter, changes }; } },
} });
const { PATCH } = await import("../app/api/profile/academic-matching/route.ts");
const request = body => new Request("http://localhost/api", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
beforeEach(() => { session = { user: { id: "user", studentId: "STUDENT1", role: "student" } }; update = null; });

test("matching consent is explicit, revocable and separate from profile sharing", async () => {
  assert.equal((await PATCH(request({ enabled: "yes" }))).status, 400);
  assert.equal(update, null);
  for (const enabled of [true, false]) {
    assert.equal((await PATCH(request({ enabled }))).status, 200);
    assert.deepEqual(update.changes, { $set: { "academicInfo.useAcademicForMatching": enabled } });
  }
  session.user.role = "employer";
  assert.equal((await PATCH(request({ enabled: true }))).status, 401);
});
