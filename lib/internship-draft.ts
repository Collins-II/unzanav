import { z } from "zod";

export const internshipDraftSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(10000),
  location: z.string().trim().min(1).max(200),
  industry: z.string().trim().min(1).max(120),
  duration: z.enum(["3 months", "6 months", "9 months", "12 months"]),
  remote: z.boolean(),
  blindReview: z.boolean().default(false),
  requiredSkills: z.array(z.string().trim().min(1).max(100)).max(30).optional(),
  minimumCumulativeAverage: z.number().min(0).max(5).nullable().optional(),
  applicationDeadline: z.iso.datetime(),
  startDate: z.iso.datetime(),
});
