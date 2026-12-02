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
const mentorId = "000000000000000000000001";
const menteeId = "000000000000000000000002";
const otherId = "000000000000000000000003";
const requestId = "000000000000000000000004";
let session;
let item;
let available;
let created;
mock.module(nextAuthNext, { namedExports: { getServerSession: async () => session } });
mock.module(new URL("./authOptions.ts", import.meta.url).href, { namedExports: { authOptions: {} } });
mock.module(new URL("./database/index.ts", import.meta.url).href, { namedExports: { connectToDatabase: async () => {} } });
mock.module(new URL("./database/models/User.ts", import.meta.url).href, { defaultExport: { exists: async () => available } });
mock.module(new URL("./database/models/Mentorship.ts", import.meta.url).href, {
  namedExports: {
    MentorProfile: { exists: async () => available, findOneAndUpdate: async () => {} },
    MentorshipRequest: {
      create: async data => { created = data; },
      updateOne: async (filter, update) => {
        const participant = filter.$or ? filter.$or.some(part => part.mentor === item.mentor || part.mentee === item.mentee) : filter.mentor === item.mentor;
        if (filter._id !== requestId || filter.status !== item.status || !participant) return { matchedCount: 0 };
        item.status = update.$set.status;
        return { matchedCount: 1 };
      },
    },
  },
});
const api = await import("../app/api/mentorship/route.ts");
const request = body => new Request("http://localhost/api/mentorship", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
});

beforeEach(() => {
  session = { user: { id: menteeId, role: "student" } };
  item = { mentor: mentorId, mentee: menteeId, status: "pending" };
  available = true;
  created = undefined;
});

test("requests use the signed-in mentee and require an available mentor", async () => {
  assert.equal((await api.POST(request({ action: "request", mentor: menteeId, message: "Help" }))).status, 400);
  available = false;
  assert.equal((await api.POST(request({ action: "request", mentor: mentorId, message: "Help" }))).status, 409);
  available = true;
  assert.equal((await api.POST(request({ action: "request", mentor: mentorId, mentee: otherId, message: "Help" }))).status, 200);
  assert.equal(created.mentee, menteeId);
});

test("only the mentor accepts requests and only participants end a mentorship", async () => {
  assert.equal((await api.POST(request({ action: "accept", id: requestId }))).status, 409);
  session.user.id = mentorId;
  assert.equal((await api.POST(request({ action: "accept", id: requestId }))).status, 200);
  session.user.id = otherId;
  assert.equal((await api.POST(request({ action: "end", id: requestId }))).status, 409);
  session.user.id = menteeId;
  assert.equal((await api.POST(request({ action: "end", id: requestId }))).status, 200);
  assert.equal(item.status, "ended");
});
