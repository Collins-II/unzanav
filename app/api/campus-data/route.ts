import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/authOptions";
import { getPortalConfig, portalRequest, PortalError } from "@/lib/portal";

export const dynamic = "force-dynamic";

// Server-side proxy to the central admin app so the API key never reaches the browser.
export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  if (!getPortalConfig()) {
    return NextResponse.json({ error: "Admin integration is not configured." }, { status: 503 });
  }

  const incoming = new URL(request.url).searchParams;
  const query: Record<string, string> = {};
  for (const key of ["type", "academicYear", "semester", "department"]) {
    const value = incoming.get(key);
    if (value) query[key] = value.slice(0, 80);
  }

  try {
    const res = await portalRequest("campus", { query });
    if (res.status >= 500) {
      console.error("Campus integration upstream failure:", { status: res.status });
      return NextResponse.json({
        error: "Central admin campus data is temporarily unavailable. Please try again shortly.",
        retryable: true,
      }, { status: 503, headers: { "Cache-Control": "private, no-store", "Retry-After": "5" } });
    }
    const body = await res.json();
    return NextResponse.json(body, { status: res.status, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Campus integration request failed:", error instanceof Error ? error.name : "UnknownError");
    const unavailable = error instanceof PortalError;
    return NextResponse.json({
      error: unavailable ? error.message : "Invalid response from admin app.",
      retryable: true,
    }, { status: unavailable ? 503 : 502, headers: { "Cache-Control": "private, no-store", "Retry-After": "5" } });
  }
}
