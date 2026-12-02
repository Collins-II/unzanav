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
let session;
let call;
mock.module(nextAuthNext, { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./rate-limit.ts", import.meta.url).href, {
  namedExports: { rateLimit: () => {}, RateLimitError: class RateLimitError extends Error {} },
});
const { POST } = await import("../app/api/career-advisor/route.ts");
const request = body => new Request("http://localhost/api/career-advisor", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
});
beforeEach(() => {
  session = { user: { id: "student", role: "student", name: "Private Name" } };
  process.env.CAREER_AI_MODEL = "local-model";
  delete process.env.CAREER_AI_URL;
  delete process.env.CAREER_AI_PROTOCOL;
  call = undefined;
  globalThis.fetch = async (url, options) => { call = { url: String(url), options }; return Response.json({ response: "Practice interviews." }); };
});

test("advisor supports a local llama.cpp chat service", async () => {
  process.env.CAREER_AI_PROTOCOL = "llama.cpp";
  globalThis.fetch = async (url, options) => { call = { url: String(url), options }; return Response.json({ choices: [{ message: { content: "Try a practice interview." } }] }); };
  const response = await POST(request({ question: "Help" }));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).answer, "Try a practice interview.");
  assert.equal(call.url, "http://127.0.0.1:8080/v1/chat/completions");
  assert.equal(JSON.parse(call.options.body).messages[1].content, "Help");
});

test("advisor sends only the question to the configured local model", async () => {
  const result = await POST(request({ question: "How do I prepare?" }));
  assert.equal(result.status, 200);
  assert.equal((await result.json()).answer, "Practice interviews.");
  assert.equal(call.url, "http://127.0.0.1:11434/api/generate");
  assert.equal(call.options.redirect, "error");
  assert.equal(JSON.stringify(call.options.body).includes("Private Name"), false);
});

test("advisor requires a student and refuses unconfigured or non-local services", async () => {
  session.user.role = "employer";
  assert.equal((await POST(request({ question: "Help" }))).status, 401);
  session.user.role = "student";
  delete process.env.CAREER_AI_MODEL;
  assert.equal((await POST(request({ question: "Help" }))).status, 503);
  process.env.CAREER_AI_MODEL = "local-model";
  process.env.CAREER_AI_URL = "http://example.com";
  assert.equal((await POST(request({ question: "Help" }))).status, 503);
  assert.equal(call, undefined);
});
