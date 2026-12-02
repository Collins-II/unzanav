import assert from "node:assert/strict";
import { mock, test } from "node:test";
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

let metrics = null;
mock.module(new URL("./admin.ts", import.meta.url).href, { namedExports: { checkAdminAccess: async () => ({}) } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
for (const name of ["User", "Report"]) {
  mock.module(new URL(`./database/models/${name}.ts`, import.meta.url).href, { defaultExport: { countDocuments: async () => 0 } });
}
mock.module(new URL("./database/models/SystemMetrics.ts", import.meta.url).href, { defaultExport: {
  findOne: () => ({ sort: async () => metrics }),
} });
const { GET } = await import("../app/api/admin/stats/route.ts");
const request = new Request("http://localhost/api/admin/stats");

test("unavailable revenue and system metrics are not reported as real values", async () => {
  const { data } = await (await GET(request)).json();
  assert.equal(data.revenue, null);
  assert.equal(data.system.uptime, null);
  assert.equal(data.system.healthScore, null);
  assert.equal(data.system.errorRate, null);
});

test("genuine zero-valued measurements are retained", async () => {
  metrics = { uptime: 0, healthScore: 0, errorRate: 0 };
  const { data } = await (await GET(request)).json();
  assert.equal(data.system.uptime, 0);
  assert.equal(data.system.healthScore, 0);
  assert.equal(data.system.errorRate, 0);
});
