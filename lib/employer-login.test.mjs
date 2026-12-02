import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { createRequire, registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const credentialsProvider = pathToFileURL(createRequire(import.meta.url).resolve("next-auth/providers/credentials")).href;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next-auth/providers/credentials") return nextResolve(credentialsProvider, context);
    if (specifier.startsWith("@/")) {
      let url = new URL(`../${specifier.slice(2)}.ts`, import.meta.url);
      if (!existsSync(fileURLToPath(url))) url = new URL(`../${specifier.slice(2)}/index.ts`, import.meta.url);
      return nextResolve(url.href, context);
    }
    return nextResolve(specifier, context);
  },
});
let account;
let lookup;
mock.module(credentialsProvider, { defaultExport: options => options });
mock.module(new URL("./database/models/User.ts", import.meta.url).href, { defaultExport: {} });
mock.module(new URL("./database/models/Employer.ts", import.meta.url).href, {
  defaultExport: { findOne: query => { lookup = query; return { select: async () => account }; } },
});
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./database/errors.ts", import.meta.url).href, { namedExports: { logApiError: () => {} } });
mock.module(new URL("./rate-limit.ts", import.meta.url).href, {
  namedExports: { clientIp: () => "test", rateLimit: () => {}, RateLimitError: class RateLimitError extends Error {} },
});
const { default: bcrypt } = await import("bcryptjs");
const { authOptions } = await import("./authOptions.ts");
const provider = authOptions.providers.find(item => item.id === "employer");
const password = "safe-password-123";
const hash = await bcrypt.hash(password, 4);

beforeEach(() => {
  account = { _id: "id", name: "Employer", email: "work@example.com", active: true, sessionVersion: 4, passwordHash: hash, failedLogins: 0, save: async () => {} };
  lookup = undefined;
});

test("employer credentials authenticate separately and carry the session version", async () => {
  const result = await provider.authorize({ email: " WORK@example.com ", password }, { headers: {} });
  assert.deepEqual(lookup, { email: "work@example.com" });
  assert.equal(result.role, "employer");
  assert.equal(result.sessionVersion, 4);
  account.active = false;
  assert.equal(await provider.authorize({ email: account.email, password }, { headers: {} }), null);
});

test("invalid passwords lock an employer after repeated failures", async () => {
  account.failedLogins = 4;
  assert.equal(await provider.authorize({ email: account.email, password: "wrong" }, { headers: {} }), null);
  assert.ok(account.lockedUntil > new Date());
  await assert.rejects(() => provider.authorize({ email: account.email, password }, { headers: {} }), /temporarily locked/);
});
