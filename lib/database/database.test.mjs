import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { beforeEach, mock, test } from "node:test";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/server") return nextResolve("next/server.js", context);
    if (specifier === "@/lib/database/errors") {
      return nextResolve(new URL("./errors.ts", import.meta.url).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const uri = "mongodb+srv://test-user:test-password@example.invalid/campus";
process.env.MONGODB_URI = uri;
delete process.env.DNS_SERVERS;
delete globalThis.mongooseCache;

const events = [];
let connectError;
let connectCalls;
const connection = Object.assign(new EventEmitter(), { readyState: 0 });
const mongoose = {
  connection,
  async connect(connectionString, options) {
    events.push("connect");
    connectCalls.push({ connectionString, options });
    if (connectError) throw connectError;
    connection.readyState = 1;
    return mongoose;
  },
};

mock.module("node:dns/promises", {
  defaultExport: {
    setServers(servers) {
      if (servers.includes("not-an-ip")) throw new TypeError("invalid");
      events.push({ promiseDnsServers: servers });
    },
  },
});
mock.module("mongoose", { defaultExport: mongoose });

const { connectToDatabase, getMongoConnectionDiagnostics, mongoConnectionOptions } =
  await import("./index.ts");
const { MongoConnectionError } = await import("./errors.ts");

beforeEach(() => {
  connection.readyState = 0;
  globalThis.mongooseCache.conn = null;
  globalThis.mongooseCache.promise = null;
  connectError = undefined;
  connectCalls = [];
  events.length = 0;
  delete process.env.DNS_SERVERS;
});

test("configures DNS before opening one resilient Atlas connection", async () => {
  assert.equal(await connectToDatabase(), mongoose);
  assert.deepEqual(events, [{ promiseDnsServers: ["8.8.8.8", "1.1.1.1"] }, "connect"]);
  assert.deepEqual(connectCalls, [{ connectionString: uri, options: mongoConnectionOptions }]);
  assert.ok(mongoConnectionOptions.socketTimeoutMS > 0);
  assert.ok(mongoConnectionOptions.maxIdleTimeMS > 0);
});

test("uses DNS_SERVERS when valid and falls back to public resolvers when invalid", async () => {
  process.env.DNS_SERVERS = " 9.9.9.9 , 1.0.0.1 ";
  await connectToDatabase();
  assert.deepEqual(events[0], { promiseDnsServers: ["9.9.9.9", "1.0.0.1"] });

  globalThis.mongooseCache.conn = null;
  globalThis.mongooseCache.promise = null;
  events.length = 0;
  process.env.DNS_SERVERS = "not-an-ip";
  const warn = mock.method(console, "warn", () => {});
  try {
    await connectToDatabase();
  } finally {
    warn.mock.restore();
  }
  assert.deepEqual(events[0], { promiseDnsServers: ["8.8.8.8", "1.1.1.1"] });
});

test("concurrent requests share a single connection attempt", async () => {
  const [first, second] = await Promise.all([connectToDatabase(), connectToDatabase()]);
  assert.equal(first, mongoose);
  assert.equal(second, mongoose);
  assert.equal(connectCalls.length, 1);
});

test("a transient disconnect keeps the existing client instead of opening another", async () => {
  await connectToDatabase();
  const warn = mock.method(console, "warn", () => {});
  try {
    connection.readyState = 0;
    connection.emit("disconnected");
    assert.equal(await connectToDatabase(), mongoose);
    assert.equal(connectCalls.length, 1);
  } finally {
    warn.mock.restore();
  }
});

test("an explicit close allows a later request to reconnect", async () => {
  await connectToDatabase();
  connection.readyState = 0;
  connection.emit("close");
  assert.equal(await connectToDatabase(), mongoose);
  assert.equal(connectCalls.length, 2);
});

test("failed connections remain retryable and logs do not expose credentials", async () => {
  connectError = Object.assign(new Error(`querySrv failed: ${uri}`), { code: "ECONNREFUSED" });
  const logs = [];
  const logger = mock.method(console, "error", (...args) => logs.push(args));
  try {
    await assert.rejects(connectToDatabase(), error => {
      assert.ok(error instanceof MongoConnectionError);
      assert.equal(error.reason, "unavailable");
      return true;
    });
    assert.equal(globalThis.mongooseCache.conn, null);
    assert.equal(globalThis.mongooseCache.promise, null);
    assert.equal(logs[0][1].errorCode, "ECONNREFUSED");
    connection.emit("error", connectError);
    assert.doesNotMatch(JSON.stringify(logs), /test-user|test-password|example\.invalid/);
    connectError = undefined;
    assert.equal(await connectToDatabase(), mongoose);
    assert.equal(connectCalls.length, 2);
  } finally {
    logger.mock.restore();
  }
});

test("connection diagnostics report configuration without revealing the URI", () => {
  assert.deepEqual(getMongoConnectionDiagnostics(), {
    isConfigured: true,
    isAtlasUri: true,
    usesLocalhost: false,
    envSource: "MONGODB_URI",
  });
});
