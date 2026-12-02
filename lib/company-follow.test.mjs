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

const userId = "0123456789abcdef01234567";
let session, company, change;
mock.module("next-auth/next", { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./phase2-models.ts", import.meta.url).href, { namedExports: { Company: {
  findById: () => ({ select: () => ({ lean: async () => company }) }),
  findOneAndUpdate: (filter, update) => {
    change = { filter, update };
    return { lean: async () => company };
  },
} } });

const follow = await import("../app/api/companies/[id]/follow/route.ts");
const params = { params: Promise.resolve({ id: "abcdefabcdefabcdefabcdef" }) };
const request = new Request("http://localhost/api/companies/example/follow");

beforeEach(() => {
  session = { user: { id: userId, role: "student" } };
  company = { followers: [userId], followersCount: 1 };
  change = null;
});

test("follow status is derived from the signed-in user and is not cacheable", async () => {
  const response = await follow.GET(request, params);
  assert.equal((await response.json()).following, true);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  session = null;
  assert.equal((await follow.GET(request, params)).status, 401);
});

test("follow and unfollow use conditional atomic updates for the signed-in student", async () => {
  assert.equal((await follow.POST(request, params)).status, 200);
  assert.deepEqual(change.filter.followers, { $ne: userId });
  assert.ok(Array.isArray(change.update));
  assert.deepEqual(change.update[1], { $set: { followersCount: { $size: "$followers" } } });
  assert.equal((await follow.DELETE(request, params)).status, 200);
  assert.equal(change.filter.followers, userId);
  assert.ok(Array.isArray(change.update));
  session.user.role = "staff";
  assert.equal((await follow.POST(request, params)).status, 401);
});
