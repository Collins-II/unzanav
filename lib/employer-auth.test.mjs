import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { createRequire, registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const nextAuth = pathToFileURL(createRequire(import.meta.url).resolve("next-auth")).href;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next-auth") return nextResolve(nextAuth, context);
    if (specifier.startsWith("@/")) {
      let url = new URL(`../${specifier.slice(2)}.ts`, import.meta.url);
      if (!existsSync(fileURLToPath(url))) url = new URL(`../${specifier.slice(2)}/index.ts`, import.meta.url);
      return nextResolve(url.href, context);
    }
    return nextResolve(specifier, context);
  },
});

let session;
let account;
let approved;
let filter;
mock.module(nextAuth, { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./database/models/Employer.ts", import.meta.url).href, {
  defaultExport: { findOne: query => {
    filter = query;
    return { lean: async () => account && account._id === query._id && account.active && account.sessionVersion === query.sessionVersion ? account : null };
  } },
});
mock.module(new URL("./phase2-models.ts", import.meta.url).href, {
  namedExports: { Company: { exists: async query => approved && query._id === account.company && query.verified } },
});
const { getActiveEmployer } = await import("./employer-auth.ts");

beforeEach(() => {
  session = { user: { id: "employer", role: "employer", sessionVersion: 2 } };
  account = { _id: "employer", active: true, sessionVersion: 2, company: "company" };
  approved = true;
  filter = undefined;
});

test("only active employer sessions for approved companies are accepted", async () => {
  assert.equal(await getActiveEmployer(), account);
  assert.deepEqual(filter, { _id: "employer", active: true, sessionVersion: 2 });
  approved = false;
  assert.equal(await getActiveEmployer(), null);
  approved = true;
  account.active = false;
  assert.equal(await getActiveEmployer(), null);
});

test("student and revoked or outdated sessions are rejected", async () => {
  session.user.role = "student";
  assert.equal(await getActiveEmployer(), null);
  assert.equal(filter, undefined);
  session.user.role = "employer";
  account.sessionVersion++;
  assert.equal(await getActiveEmployer(), null);
  delete session.user.sessionVersion;
  assert.equal(await getActiveEmployer(), null);
});
