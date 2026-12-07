import { NextRequest, NextResponse } from "next/server";
import { IbError, listOpportunities } from "@/lib/internbridge";
import { getStudentSession } from "@/lib/student-session";

/** Opportunities are published by recruiters on InternBridge; this route only relays them to signed-in students. */
export async function GET(request: NextRequest) {
  if (!await getStudentSession()) return NextResponse.json({ success: false, error: "Student sign-in required." }, { status: 401 });
  const p = request.nextUrl.searchParams;
  const page = Math.max(1, Number(p.get("page")) || 1);
  const limit = Math.min(50, Math.max(1, Number(p.get("limit")) || 20));
  try {
    const result = await listOpportunities({
      q: p.get("search")?.slice(0, 100) || undefined,
      type: p.get("type") || undefined,
      workMode: p.get("workMode") || undefined,
      page, limit,
    });
    return NextResponse.json({
      success: true, data: result.data,
      pagination: { page, limit, total: result.meta.total, pages: Math.max(1, Math.ceil(result.meta.total / limit)) },
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const status = error instanceof IbError ? error.status : 500;
    return NextResponse.json({ success: false, error: error instanceof IbError ? error.message : "Failed to fetch opportunities" }, { status });
  }
}

export function POST() {
  return NextResponse.json({ success: false, error: "Opportunities are managed on InternBridge." }, { status: 410 });
}
