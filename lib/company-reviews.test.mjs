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

const userId = "0123456789abcdef01234567", companyId = "abcdefabcdefabcdefabcdef";
let session, completion, created, duplicate, query, reviewPipeline;
mock.module("next-auth/next", { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./database/models/User.ts", import.meta.url).href, { defaultExport: { exists: async () => true } });
mock.module(new URL("./employer-auth.ts", import.meta.url).href, { namedExports: { getActiveEmployer: async () => null } });
mock.module(new URL("./phase2-models.ts", import.meta.url).href, { namedExports: {
  Company: { exists: async () => true, findById: () => ({ select: () => ({ lean: () => ({ exec: async () => ({ _id: companyId }) }) }) }) },
  Application: { findOne: filter => { query = filter; return { select: () => ({ lean: async () => completion }) }; } },
  CompanyReview: {
    init: async () => {},
    create: async data => { if (duplicate) throw { code: 11000 }; created = data; },
    aggregate: async pipeline => {
      if (pipeline.some(stage => stage.$group)) return [];
      reviewPipeline = pipeline;
      return pipeline.some(stage => stage.$facet) ? [{ reviews: [], count: [] }] : [];
    },
  },
} });
const route = await import("../app/api/companies/[id]/reviews/route.ts");
const detail = await import("../app/api/companies/[id]/route.ts");
const params = { params: Promise.resolve({ id: companyId }) };
const post = body => route.POST(new Request("http://localhost/api/reviews", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
}), params);

beforeEach(() => {
  session = { user: { id: userId, role: "student" } };
  completion = null; created = null; duplicate = false; query = null; reviewPipeline = null;
});

test("an accepted offer without administrator-confirmed completion cannot publish a review", async () => {
  assert.equal((await post({ rating: 5, review: "Good experience" })).status, 403);
  assert.deepEqual(query.completionVerifiedAt, { $type: "date" });
  assert.deepEqual(query.completionVerifiedBy, { $type: "objectId" });
  assert.equal(created, null);
});

test("a confirmed student may publish once, anonymously", async () => {
  completion = { _id: "application", internship: "internship" };
  assert.equal((await post({ rating: 4, review: "Learned a lot", verified: false })).status, 201);
  assert.equal(created.anonymous, true);
  assert.equal(created.verified, true);
  assert.equal(created.completionApplication, "application");
  assert.equal(created.reviewKey, `${companyId}:${userId}`);
  duplicate = true;
  assert.equal((await post({ rating: 4, review: "Another review" })).status, 409);
  session.user.role = "employer";
  assert.equal((await post({ rating: 4, review: "Review" })).status, 401);
});

test("public review lists exclude legacy reviews without completion evidence", async () => {
  assert.equal((await route.GET(new Request("http://localhost/api/reviews"), params)).status, 200);
  assert.deepEqual(reviewPipeline[0].$match.completionApplication, { $type: "objectId" });
  assert.equal(reviewPipeline[1].$lookup.from, "applications");
  assert.ok(JSON.stringify(reviewPipeline[2]).includes("completionVerifiedAt"));
});

test("company detail also checks current completion before exposing recent reviews", async () => {
  const response = await detail.GET(new Request("http://localhost/api/companies"), params);
  assert.equal(response.status, 200);
  assert.equal(reviewPipeline[1].$lookup.from, "applications");
  assert.ok(JSON.stringify(reviewPipeline[2]).includes("completionVerifiedAt"));
});
