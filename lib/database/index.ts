import mongoose from "mongoose";
import dns from "node:dns/promises";
import { MongoConnectionError } from "@/lib/database/errors";

const DEFAULT_DNS_SERVERS = ["8.8.8.8", "1.1.1.1"];

const MONGODB_URI = (
  process.env.MONGODB_URI ||
  process.env.MONGODB_URL ||
  process.env.DATABASE_URL ||
  ""
)
  .trim()
  .replace(/^['"]|['"]$/g, "");

/**
 * Tuned for networks that silently drop or stall long-lived TLS connections:
 * idle pooled sockets are recycled, stalled sockets time out (so retryable
 * reads/writes move to a fresh connection), and server selection waits long
 * enough to ride through a short outage instead of failing immediately.
 */
export const mongoConnectionOptions = {
  autoIndex: true,
  family: 4,
  maxPoolSize: 10,
  minPoolSize: 0,
  maxIdleTimeMS: 30_000,
  connectTimeoutMS: 10_000,
  socketTimeoutMS: 20_000,
  serverSelectionTimeoutMS: 20_000,
  heartbeatFrequencyMS: 10_000,
  bufferTimeoutMS: 20_000,
  retryReads: true,
  retryWrites: true,
} as const;

export function getMongoConnectionDiagnostics() {
  return {
    isConfigured: Boolean(MONGODB_URI),
    isAtlasUri: /mongodb\+srv:\/\//i.test(MONGODB_URI),
    usesLocalhost: /localhost|127\.0\.0\.1/i.test(MONGODB_URI),
    envSource: process.env.MONGODB_URI
      ? "MONGODB_URI"
      : process.env.MONGODB_URL
        ? "MONGODB_URL"
        : process.env.DATABASE_URL
          ? "DATABASE_URL"
          : "not configured",
  };
}

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  listening?: boolean;
}

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = (globalThis.mongooseCache ??= { conn: null, promise: null });

function errorSummary(error: unknown) {
  const errorName = error instanceof Error ? error.name : "UnknownError";
  const errorCode =
    error && typeof error === "object" && "code" in error &&
    (typeof error.code === "string" || typeof error.code === "number")
      ? error.code
      : undefined;
  return { errorName, errorCode };
}

// The MongoDB driver uses the promise resolver for Atlas SRV and TXT lookups.
function configureDnsServers() {
  const configured = (process.env.DNS_SERVERS ?? "")
    .split(",")
    .map(server => server.trim())
    .filter(Boolean);
  try {
    dns.setServers(configured.length ? configured : DEFAULT_DNS_SERVERS);
  } catch {
    console.warn("DNS_SERVERS is invalid; using the default public resolvers.");
    dns.setServers(DEFAULT_DNS_SERVERS);
  }
}

function watchConnection() {
  if (cached.listening) return;
  cached.listening = true;
  const connection = mongoose.connection;
  connection.on("disconnected", () => {
    console.warn("MongoDB connection lost; the driver is reconnecting.");
  });
  connection.on("reconnected", () => {
    console.info("MongoDB connection restored.");
  });
  connection.on("error", (error: unknown) => {
    console.error("MongoDB connection error:", errorSummary(error));
  });
  // Only an explicit close ends the client; transient outages are recovered by the driver.
  connection.on("close", () => {
    cached.conn = null;
    cached.promise = null;
  });
}

export async function connectToDatabase() {
  const diagnostics = getMongoConnectionDiagnostics();
  if (!MONGODB_URI) {
    console.error("MongoDB configuration is missing.", diagnostics);
    throw new MongoConnectionError("configuration");
  }

  if (/localhost|127\.0\.0\.1/i.test(MONGODB_URI)) {
    console.error("MongoDB configuration is invalid for this deployment.", diagnostics);
    throw new MongoConnectionError("configuration");
  }

  // After the first successful connection, keep the single client even while it
  // is reconnecting. Opening another client here would leak sockets and monitors.
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    watchConnection();
    configureDnsServers();
    cached.promise = mongoose.connect(MONGODB_URI, mongoConnectionOptions);
  }

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (error) {
    cached.promise = null;
    cached.conn = null;
    console.error("MongoDB connection failed:", {
      ...diagnostics,
      ...errorSummary(error),
    });
    throw new MongoConnectionError("unavailable");
  }
}
