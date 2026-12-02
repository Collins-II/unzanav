import { randomUUID, timingSafeEqual } from "node:crypto";
import { connectToDatabase } from "@/lib/database";
import User from "@/lib/database/models/User";
import { Application } from "@/lib/phase2-models";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const apiKey = process.env.SENDGRID_API_KEY;
  const from = process.env.SENDGRID_FROM_EMAIL;
  if (!secret || secret.length < 32 || !apiKey || !from) {
    return Response.json({ error: "Reminder service is not configured." }, { status: 503 });
  }
  const expected = Buffer.from(`Bearer ${secret}`);
  const provided = Buffer.from(request.headers.get("authorization") ?? "");
  if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }
  try {
    await connectToDatabase();
    const now = new Date();
    const due = {
      status: "interviewing",
      "interview.scheduledAt": { $gt: now, $lte: new Date(now.getTime() + 24 * 60 * 60 * 1000) },
      "interview.outcome": { $exists: false },
      "interview.reminderSentAt": { $exists: false },
      "interview.reminderSkippedAt": { $exists: false },
      $or: [{ "interview.reminderClaimUntil": { $exists: false } }, { "interview.reminderClaimUntil": { $lte: now } }],
    };
    const candidates = await Application.find(due).select("_id").sort({ "interview.scheduledAt": 1 }).limit(20).lean();
    let sent = 0;
    let skipped = 0;
    let failed = 0;
    for (const candidate of candidates) {
      const claimId = randomUUID();
      const claim = await Application.findOneAndUpdate(
        { ...due, _id: candidate._id },
        { $set: { "interview.reminderClaimId": claimId, "interview.reminderClaimUntil": new Date(Date.now() + 5 * 60 * 1000) } },
        { new: true }
      ).select("student interview.scheduledAt").lean();
      if (!claim?.interview?.scheduledAt) continue;
      const ownership = { _id: claim._id, status: "interviewing", "interview.scheduledAt": claim.interview.scheduledAt, "interview.reminderClaimId": claimId, "interview.outcome": { $exists: false } };
      try {
        const student = await User.findOne({ _id: claim.student, role: "student", status: "active" }).select("email notifications.email").lean();
        if (!student || !student.email || student.notifications?.email === false) {
          await Application.updateOne(ownership, { $set: { "interview.reminderSkippedAt": new Date() }, $unset: { "interview.reminderClaimId": "", "interview.reminderClaimUntil": "" } });
          skipped++;
          continue;
        }
        if (!await Application.exists(ownership)) continue;
        const response = await fetch("https://api.sendgrid.com/v3/mail/send", {
          method: "POST",
          headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            personalizations: [{ to: [{ email: student.email }] }],
            from: { email: from },
            subject: "Upcoming internship interview",
            content: [{ type: "text/plain", value: `Your internship interview is scheduled for ${claim.interview.scheduledAt.toISOString()}. Sign in to UNZA Navigator and open My Applications for details.` }],
          }),
          signal: AbortSignal.timeout(15_000),
        });
        if (!response.ok) throw new Error(`SendGrid returned HTTP ${response.status}`);
        const updated = await Application.updateOne(ownership, { $set: { "interview.reminderSentAt": new Date() }, $unset: { "interview.reminderClaimId": "", "interview.reminderClaimUntil": "" } });
        if (!updated.matchedCount) console.warn("Interview changed while its reminder was being sent.");
        sent++;
      } catch (error) {
        console.error("Interview reminder delivery failed:", error instanceof Error ? error.message : "Unknown error");
        await Application.updateOne(ownership, { $unset: { "interview.reminderClaimId": "", "interview.reminderClaimUntil": "" } });
        failed++;
      }
    }
    return Response.json({ sent, skipped, failed }, { status: failed ? 503 : 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("GET /api/jobs/interview-reminders:", error);
    return Response.json({ error: "Could not process interview reminders." }, { status: 500 });
  }
}
