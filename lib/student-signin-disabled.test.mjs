import assert from "node:assert/strict";
import { mock, test } from "node:test";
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
let disabled = true;
const user = {
  _id: "111111111111111111111111", studentId: "SYNTH", name: "Synthetic", email: "synthetic@example.invalid",
  password: "$2b$12$placeholder", status: "active", role: "student",
  get loginDisabled() { return disabled; },
  save: async () => {},
};
mock.module(new URL("./database/models/User.ts", import.meta.url).href, { defaultExport: {
  findOne: () => ({ select: async () => user }),
} });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./database/errors.ts", import.meta.url).href, { namedExports: { logApiError: () => {} } });
mock.module("bcryptjs", { defaultExport: { compare: async () => true, hash: async () => "hash" } });
mock.module("next-auth/providers/credentials", { defaultExport: (options) => options });
const { authOptions } = await import("./authOptions.ts");
const authorize = authOptions.providers[0].authorize;

test("active students with explicitly disabled sign-in cannot authenticate even with a matching password", async () => {
  disabled = true;
  assert.equal(await authorize({ studentId: "SYNTH", password: "anything" }, { headers: {} }), null);
  disabled = false;
  assert.equal((await authorize({ studentId: "SYNTH", password: "anything" }, { headers: {} })).studentId, "SYNTH");
});
