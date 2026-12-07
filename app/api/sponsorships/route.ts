import mongoose from "mongoose";
import { z } from "zod";
import { connectToDatabase } from "@/lib/database";
import { apiErrorResponse } from "@/lib/database/errors";

const placementSchema = z.enum(["wayfinding", "timetable", "notices"]);

export async function GET(request: Request) {
  const placement = placementSchema.safeParse(new URL(request.url).searchParams.get("placement"));
  if (!placement.success) return Response.json({ error: "Invalid sponsorship placement." }, { status: 400 });
  try {
    await connectToDatabase();
    const now = new Date();
    const rows = await mongoose.connection.collection("campuscontent").aggregate([
      { $match: { kind: "sponsorship", status: "published", placement: placement.data, startsAt: { $lte: now }, endsAt: { $gt: now } } },
      { $lookup: { from: "companies", localField: "company", foreignField: "_id", as: "company" } },
      { $unwind: "$company" },
      { $match: { "company.verified": true } },
      { $sort: { startsAt: -1, _id: -1 } },
      { $limit: 11 },
      { $project: { title: 1, description: 1, endsAt: 1, "company.name": 1 } },
    ]).toArray();
    return Response.json({ sponsors: rows.slice(0, 10), hasMore: rows.length > 10, serverNow: now }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error, "sponsorships.get", "Sponsorship information is unavailable.");
  }
}
