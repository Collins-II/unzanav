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
let session, active, pipeline, results;
mock.module("next-auth", { namedExports: { getServerSession: async () => session } });
mock.module("mongoose", { defaultExport: { connection: {
  collection: name => {
    assert.equal(name, "gradebatches");
    return { aggregate: stages => { pipeline = stages; return { toArray: async () => results }; } };
  },
} } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./database/models/User.ts", import.meta.url).href, { defaultExport: { exists: async () => active } });
const route = await import("../app/api/academic/route.ts");
const sync = await import("../app/api/academic/sync/route.ts");
const get = (query = "") => route.GET(new Request(`http://localhost/api/academic${query}`));
beforeEach(() => { session = { user: { id: "user1", studentId: "S1", role: "student" } }; active = true; pipeline = null; results = []; });

test("only an active student can read their own released results", async () => {
  assert.equal((await get("?studentId=S2")).status, 403);
  assert.equal(pipeline, null);
  active = false;
  assert.equal((await get()).status, 403);
  active = true; session.user.role = "employer";
  assert.equal((await get()).status, 401);
  session.user.role = "student";
  const response = await get();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(pipeline[0], { $match: { status: "released", "rows.studentId": "S1" } });
  assert.deepEqual(pipeline[2], { $match: { "rows.studentId": "S1" } });
  assert.equal(pipeline[4].$group.result.$first, "$rows");
});

test("results are bounded and legacy writes are disabled", async () => {
  results = Array.from({ length: 501 }, (_, i) => ({ courseCode: String(i) }));
  const data = await (await get()).json();
  assert.equal(data.results.length, 500);
  assert.equal(data.hasMore, true);
  assert.equal((await route.POST()).status, 410);
  assert.equal((await sync.POST()).status, 410);
});
