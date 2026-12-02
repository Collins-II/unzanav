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
const userId = "000000000000000000000001";
let session;
let record;
let filter;
mock.module(nextAuthNext, { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./database/models/User.ts", import.meta.url).href, { defaultExport: { exists: async query => query._id === userId ? { _id: userId } : null } });
mock.module(new URL("./database/models/DemographicConsent.ts", import.meta.url).href, { defaultExport: {
  findOne: query => { filter = query; return { select() { return this; }, lean: async () => record && record.expiresAt > query.expiresAt.$gt ? record : null }; },
  findOneAndUpdate: async (query, update) => { filter = query; record = update.$set; },
  deleteOne: async query => { filter = query; record = null; },
} });
const api = await import("../app/api/demographic-consent/route.ts");
const post = body => api.POST(new Request("http://localhost/api/demographic-consent", { method: "POST", body: JSON.stringify(body) }));
beforeEach(() => { session = { user: { id: userId, role: "student" } }; record = null; filter = undefined; });

test("analytics is opt-in, account-scoped, expires, and can be withdrawn", async () => {
  assert.equal((await (await api.GET()).json()).consent, null);
  assert.equal((await post({ action: "consent", ageBand: "18-24", user: "someone-else" })).status, 200);
  assert.equal(filter.user, userId);
  assert.ok(record.expiresAt.getTime() > Date.now() + 364 * 86400_000);
  assert.equal((await (await api.GET()).json()).consent.ageBand, "18-24");
  record.expiresAt = new Date(Date.now() - 1);
  assert.equal((await (await api.GET()).json()).consent, null);
  assert.equal((await post({ action: "withdraw" })).status, 200);
  assert.equal(filter.user, userId);
  assert.equal(record, null);
});

test("invalid bands and inactive or unsigned-in accounts cannot consent", async () => {
  assert.equal((await post({ action: "consent", ageBand: "unknown" })).status, 400);
  session = null;
  assert.equal((await post({ action: "consent", ageBand: "18-24" })).status, 401);
  assert.equal(record, null);
});
