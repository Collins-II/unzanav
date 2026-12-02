import { Types } from "mongoose";
import { CompanyReview } from "@/lib/phase2-models";

export const confirmedReviewStages = [
  { $lookup: {
    from: "applications",
    localField: "completionApplication",
    foreignField: "_id",
    as: "completion",
  } },
  { $match: { $expr: { $anyElementTrue: [{ $map: {
    input: "$completion",
    as: "application",
    in: { $and: [
      { $eq: ["$$application.company", "$company"] },
      { $eq: ["$$application.student", "$student"] },
      { $eq: [{ $type: "$$application.completionVerifiedAt" }, "date"] },
      { $eq: [{ $type: "$$application.completionVerifiedBy" }, "objectId"] },
    ] },
  } }] } } },
];

export async function confirmedReviewSummaries(companyIds: Types.ObjectId[]) {
  if (!companyIds.length) return new Map<string, { averageRating: number; reviewsCount: number }>();
  const rows = await CompanyReview.aggregate<{ _id: Types.ObjectId; averageRating: number; reviewsCount: number }>([
    { $match: { company: { $in: companyIds }, verified: true, completionApplication: { $type: "objectId" } } },
    ...confirmedReviewStages,
    { $group: { _id: "$company", averageRating: { $avg: "$rating" }, reviewsCount: { $sum: 1 } } },
  ]);
  return new Map(rows.map(row => [String(row._id), {
    averageRating: Math.round(row.averageRating * 100) / 100,
    reviewsCount: row.reviewsCount,
  }]));
}
