import { NextResponse } from "next/server";
import { campusProgrammes } from "@/lib/admin-campus-data";
import { apiErrorResponse } from "@/lib/database/errors";

export async function GET() {
  try {
    return NextResponse.json(await campusProgrammes(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error, "programmes.get", "Unable to load study programmes.");
  }
}
