import { serviceUrl } from "./service-url.mjs";

/**
 * Single connection point between the UNZA student app and the central admin app.
 * Server-only: the integration key must never reach the browser, so client components
 * go through this app's own `/api/*` routes.
 */

export const PORTAL_TIMEOUT_MS = 20000;

/** Idempotent reads get a second attempt after transient failures; writes are never auto-retried to avoid duplicate bookings. */
const GET_ATTEMPT_TIMEOUTS_MS = [8000, 14000];
const GET_RETRY_STATUSES = new Set([502, 503, 504]);
const GET_RETRY_BACKOFF_MS = 300;

export class PortalError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export type PortalConfig = { baseUrl: string; key: string };

/** Returns `null` when ADMIN_APP_URL or STUDENT_APP_API_KEY is missing or invalid. */
export function getPortalConfig(): PortalConfig | null {
  const raw = serviceUrl(process.env.ADMIN_APP_URL);
  const key = process.env.STUDENT_APP_API_KEY?.trim();
  if (!raw || !key) return null;
  return { baseUrl: raw, key };
}

export const portalAdminUrl = () => {
  const config = getPortalConfig();
  return config ? new URL("/admin", config.baseUrl).href : null;
};

type PortalInit = {
  method?: "GET" | "POST" | "PATCH";
  query?: Record<string, string | undefined>;
  body?: Record<string, unknown>;
};

/**
 * Calls an admin `/api/integration/*` endpoint with the shared key and a timeout.
 * GET requests are retried once on network failures and transient 5xx responses.
 * Throws `PortalError` (503 when unconfigured, 502 when unreachable); the caller handles HTTP status codes.
 */
export async function portalRequest(path: string, init: PortalInit = {}): Promise<Response> {
  const config = getPortalConfig();
  if (!config) throw new PortalError("Central admin integration is not configured.", 503);
  const url = new URL(`${config.baseUrl}/api/integration/${path.replace(/^\/+/, "")}`);
  for (const [name, value] of Object.entries(init.query ?? {})) if (value) url.searchParams.set(name, value);
  const method = init.method ?? "GET";
  const attemptTimeouts = method === "GET" ? GET_ATTEMPT_TIMEOUTS_MS : [PORTAL_TIMEOUT_MS];
  for (let attempt = 0; attempt < attemptTimeouts.length; attempt++) {
    const lastAttempt = attempt === attemptTimeouts.length - 1;
    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", "x-student-app-key": config.key },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(attemptTimeouts[attempt]),
        ...(method !== "GET" ? { body: JSON.stringify(init.body ?? {}) } : {}),
      });
      if (!lastAttempt && GET_RETRY_STATUSES.has(response.status)) {
        console.error("[portal] retrying after transient admin response", JSON.stringify({ path, status: response.status, attempt }));
        await new Promise((resolve) => setTimeout(resolve, GET_RETRY_BACKOFF_MS));
        continue;
      }
      return response;
    } catch (error) {
      const cause = error instanceof Error ? error.cause : undefined;
      const code = cause && typeof cause === "object" && "code" in cause && typeof cause.code === "string" ? cause.code : undefined;
      console.error("[portal] admin app unreachable", JSON.stringify({
        path, origin: url.origin, error: error instanceof Error ? error.name : "UnknownError", code, attempt,
      }));
      if (lastAttempt) throw new PortalError("Central admin is temporarily unavailable.", 502);
      await new Promise((resolve) => setTimeout(resolve, GET_RETRY_BACKOFF_MS));
    }
  }
  throw new PortalError("Central admin is temporarily unavailable.", 502);
}
