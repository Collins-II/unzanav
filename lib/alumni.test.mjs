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
let verified;
let update;
let population;
mock.module(nextAuthNext, { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./database/models/User.ts", import.meta.url).href, {
  defaultExport: { findOne: () => ({ select() { return this; }, lean: async () => ({ _id: userId, alumniVerified: verified }) }) },
});
mock.module(new URL("./database/models/AlumniProfile.ts", import.meta.url).href, {
  defaultExport: {
    findOne: () => ({ lean: async () => null }),
    find: filter => {
      assert.equal(filter.visible, true);
      const chain = { populate: value => { population = value; return chain; }, sort: () => chain, limit: () => chain, lean: async () => [{ user: { name: "Visible" } }, { user: null }] };
      return chain;
    },
    findOneAndUpdate: async (...args) => { update = args; },
  },
});
const api = await import("../app/api/alumni/route.ts");
const request = body => new Request("http://localhost/api/alumni", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
});
beforeEach(() => { session = { user: { id: userId, role: "student" } }; verified = false; update = undefined; population = undefined; });

test("only verified alumni can publish a profile, and it belongs to their account", async () => {
  const body = { visible: true, role: "Engineer", company: "Company", story: "My journey", user: "someone-else" };
  assert.equal((await api.POST(request(body))).status, 403);
  verified = true;
  assert.equal((await api.POST(request(body))).status, 200);
  assert.deepEqual(update[0], { user: userId });
  assert.equal(update[1].$set.user, undefined);
});

test("directory excludes accounts without active alumni verification", async () => {
  const response = await api.GET();
  assert.equal(response.status, 200);
  assert.equal((await response.json()).alumni.length, 1);
  assert.deepEqual(population.match, { alumniVerified: true, status: "active", role: "student" });
  session.user.role = "employer";
  assert.equal((await api.GET()).status, 401);
});
