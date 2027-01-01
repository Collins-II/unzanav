import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { upcomingCampusEvents } from "@/lib/admin-campus-data";
import { apiErrorResponse } from "@/lib/database/errors";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    return NextResponse.json({ events: await upcomingCampusEvents() }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    const response = apiErrorResponse(error, "events.get", "Unable to load upcoming campus events.");
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
}
