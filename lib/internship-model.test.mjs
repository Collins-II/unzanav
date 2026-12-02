import assert from "node:assert/strict";
import { test } from "node:test";

test("applications reference the authenticated user model", async () => {
  const { Application } = await import("./phase2-models.ts");
  assert.equal(Application.schema.path("student").options.ref, "User");
});
