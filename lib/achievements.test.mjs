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
let session, profile, connected, applied, update;
mock.module("next-auth", { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./database/models/User.ts", import.meta.url).href, { defaultExport: { exists: async () => true } });
mock.module(new URL("./phase1-models.ts", import.meta.url).href, { namedExports: {
  Connection: { exists: async () => connected },
  StudentProfessionalProfile: {
    findOne: () => ({ select: fields => ({ lean: async () => fields === "awards" ? { awards: update?.$addToSet.awards.$each ?? [] } : profile }) }),
    updateOne: async (_filter, data) => { update = data; },
  },
} });
mock.module(new URL("./phase2-models.ts", import.meta.url).href, { namedExports: {
  Application: { exists: async () => applied },
} });
const { POST } = await import("../app/api/profile/achievements/route.ts");
beforeEach(() => {
  session = { user: { id: "user", studentId: "STUDENT1", role: "student" } };
  profile = { professionalProfile: { headline: "Developer", bio: "About me" }, skills: [{ name: "SQL" }] };
  connected = true; applied = true; update = null;
});

test("existing evidence is reconciled with idempotent milestone updates", async () => {
  const response = await POST();
  assert.equal(response.status, 200);
  assert.deepEqual(update.$addToSet.awards.$each, ["profile_complete", "first_connection", "first_application"]);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
});

test("incomplete profiles and missing events are not awarded", async () => {
  profile.professionalProfile.bio = "  ";
  connected = false; applied = false;
  assert.equal((await POST()).status, 200);
  assert.equal(update, null);
  session.user.role = "employer";
  assert.equal((await POST()).status, 401);
});
