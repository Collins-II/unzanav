import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier === "next/server") return nextResolve("next/server.js", context);
  if (specifier.startsWith("@/")) {
    let url = new URL(`../${specifier.slice(2)}.ts`, import.meta.url);
    if (!existsSync(fileURLToPath(url))) url = new URL(`../${specifier.slice(2)}/index.ts`, import.meta.url);
    return nextResolve(url.href, context);
  }
  return nextResolve(specifier, context);
} });

let student, query, upstreamError;
class IbError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}
mock.module(new URL("./student-session.ts", import.meta.url).href, {
  namedExports: { getStudentSession: async () => student },
});
mock.module(new URL("./internbridge.ts", import.meta.url).href, {
  namedExports: {
    IbError,
    listOpportunities: async value => {
      query = value;
      if (upstreamError) throw upstreamError;
      return { data: [{ id: 7, title: "Graduate engineer", company: "Example" }], meta: { total: 25 } };
    },
  },
});

const { NextRequest } = await import("next/server.js");
const route = await import("../app/api/internships/route.ts");
const request = path => new NextRequest(`http://localhost${path}`);
beforeEach(() => { student = { id: "user", studentId: "student" }; query = null; upstreamError = null; });

test("opportunity feed requires a student and forwards filters to InternBridge", async () => {
  student = null;
  assert.equal((await route.GET(request("/api/internships"))).status, 401);
  assert.equal(query, null);
  student = { id: "user", studentId: "student" };
  const response = await route.GET(request("/api/internships?search=engineer&type=graduate-program&workMode=remote&page=2&limit=10"));
  const result = await response.json();
  assert.deepEqual(query, { q: "engineer", type: "graduate-program", workMode: "remote", page: 2, limit: 10 });
  assert.equal(result.data[0].id, 7);
  assert.deepEqual(result.pagination, { page: 2, limit: 10, total: 25, pages: 3 });
  assert.equal(response.headers.get("cache-control"), "private, no-store");
});

test("upstream errors are visible and local posting is retired", async () => {
  upstreamError = new IbError("The opportunities service is unavailable.", 503);
  const response = await route.GET(request("/api/internships"));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error, upstreamError.message);
  assert.equal(route.POST().status, 410);
});
