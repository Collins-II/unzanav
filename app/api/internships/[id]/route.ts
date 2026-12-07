import { NextResponse } from "next/server";
import { IbError, getOpportunity } from "@/lib/internbridge";
import { getStudentSession } from "@/lib/student-session";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await getStudentSession()) return NextResponse.json({ success: false, error: "Student sign-in required." }, { status: 401 });
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ success: false, error: "Opportunity not found" }, { status: 404 });
  try {
    return NextResponse.json({ success: true, data: await getOpportunity(id) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const status = error instanceof IbError ? error.status : 500;
    return NextResponse.json({ success: false, error: error instanceof IbError ? error.message : "Failed to fetch opportunity" }, { status });
  }
}

export function PUT() {
  return NextResponse.json({ success: false, error: "Opportunities are managed on InternBridge." }, { status: 410 });
}

export function DELETE() {
  return NextResponse.json({ success: false, error: "Opportunities are managed on InternBridge." }, { status: 410 });
}
