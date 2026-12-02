import assert from "node:assert/strict";
import { mock, test } from "node:test";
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
const workshopId = "000000000000000000000002";
let session = { user: { id: userId, role: "student" } };
let student = { _id: userId, name: "Student" };
let workshop = { title: "Workshop", company: { name: "Company" }, startsAt: new Date(), certificates: [{ _id: "certificate", user: userId, issuedAt: new Date() }] };
let filter;
mock.module(nextAuthNext, { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./phase2-models.ts", import.meta.url).href, { namedExports: {} });
mock.module(new URL("./database/models/User.ts", import.meta.url).href, { defaultExport: { findOne: () => ({ select() { return this; }, lean: async () => student }) } });
mock.module(new URL("./database/models/Training.ts", import.meta.url).href, { defaultExport: { findOne: query => {
  filter = query;
  return { populate() { return this; }, lean: async () => workshop };
} } });
const { GET } = await import("../app/api/training/certificate/[id]/route.ts");
const context = { params: Promise.resolve({ id: workshopId }) };

test("only an active participant can access their own issued certificate", async () => {
  const response = await GET(new Request("http://localhost"), context);
  assert.equal(response.status, 200);
  assert.equal(filter.attendees, userId);
  assert.equal(filter["certificates.user"], userId);
  assert.equal((await response.json()).certificate.id, "certificate");
  workshop = { ...workshop, certificates: [{ _id: "other", user: workshopId }] };
  assert.equal((await GET(new Request("http://localhost"), context)).status, 404);
  student = null;
  assert.equal((await GET(new Request("http://localhost"), context)).status, 401);
  session = null;
  assert.equal((await GET(new Request("http://localhost"), context)).status, 401);
});
