import User from "@/lib/database/models/User";
import { connectToDatabase } from "@/lib/database";
import { z } from "zod";
import { serviceUrl } from "./service-url.mjs";

/** Server-side client for the external InternBridge recruiter platform. Never import this from client components: the API key must stay on the server. */

export interface IbOpportunity {
  id: number;
  company: string;
  industry: string;
  title: string;
  description: string;
  location: string | null;
  workMode: "onsite" | "hybrid" | "remote" | string;
  type: string;
  stipend: string | null;
  skills: string[];
  deadline: string | null;
  createdAt: string;
}

export interface IbApplication {
  id: number;
  status: string;
  createdAt: string;
  opportunityId: number;
  title: string;
  company: string;
}

export class IbError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

const opportunitySchema = z.object({
  id: z.number(), company: z.string(), industry: z.string(), title: z.string(),
  description: z.string(), location: z.string().nullable(), workMode: z.string(),
  type: z.string(), stipend: z.string().nullable(), skills: z.array(z.string()),
  deadline: z.string().nullable(), createdAt: z.string(),
});
const applicationSchema = z.object({
  id: z.number(), status: z.string(), createdAt: z.string(), opportunityId: z.number(),
  title: z.string(), company: z.string(),
});

const PLACEHOLDER_KEYS = new Set(["campus_dev_key_change_me"]);
const READ_ATTEMPTS = 3;
const READ_TIMEOUT_MS = 8000;
const WRITE_TIMEOUT_MS = 20000;
const STALE_TTL_MS = 10 * 60 * 1000;
const STALE_MAX_ENTRIES = 200;
const staleReads = new Map<string, { at: number; payload: unknown }>();
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function rememberRead(path: string, payload: unknown) {
  staleReads.delete(path);
  staleReads.set(path, { at: Date.now(), payload });
  if (staleReads.size > STALE_MAX_ENTRIES) staleReads.delete(staleReads.keys().next().value as string);
}

async function ib<T>(path: string, schema: z.ZodType<T>, init: RequestInit = {}): Promise<T> {
  const key = process.env.INTERNBRIDGE_API_KEY;
  const baseUrl = serviceUrl(process.env.INTERNBRIDGE_URL || "http://localhost:4000");
  const insecureKey = process.env.NODE_ENV === "production" && (!key || PLACEHOLDER_KEYS.has(key.trim()));
  if (!key?.trim() || !baseUrl || insecureKey) throw new IbError("InternBridge is not configured securely.", 503);
  const isRead = (init.method ?? "GET") === "GET";
  const submittingApplication = path === "/applications" && init.method === "POST";
  const uncertainApplication = "Could not confirm your application. Check My applications before trying again.";
  const stale = () => {
    const hit = isRead ? staleReads.get(path) : undefined;
    if (!hit || Date.now() - hit.at > STALE_TTL_MS) return null;
    const parsed = schema.safeParse(hit.payload);
    return parsed.success ? parsed.data : null;
  };
  let res: Response | undefined;
  // Only idempotent reads are retried; writes are sent once so an application is never duplicated.
  for (let attempt = 1; attempt <= (isRead ? READ_ATTEMPTS : 1); attempt++) {
    try {
      res = await fetch(`${baseUrl}/api/v1${path}`, {
        ...init,
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(isRead ? READ_TIMEOUT_MS : WRITE_TIMEOUT_MS),
        headers: { ...init.headers, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      });
      if (!isRead || res.status < 500) break;
      if (attempt < READ_ATTEMPTS) res = undefined;
    } catch (error) {
      res = undefined;
      console.error(`InternBridge request failed (attempt ${attempt}):`, error instanceof Error ? error.name : "UnknownError");
    }
    if (attempt < READ_ATTEMPTS && isRead) await sleep(300 * 2 ** (attempt - 1));
  }
  if (!res) {
    const cached = stale();
    if (cached) return cached;
    throw new IbError(
      submittingApplication ? uncertainApplication : "The opportunities service is unreachable. Please try again shortly.",
      503,
    );
  }
  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    if (isRead && res.status >= 500) {
      const cached = stale();
      if (cached) return cached;
    }
    // Upstream 401/5xx details are internal; only pass through client-actionable errors.
    const message = submittingApplication && res.status >= 500
      ? uncertainApplication
      : res.status === 401 || res.status >= 500
      ? "The opportunities service is unavailable."
      : typeof payload?.error === "string" ? payload.error : "Request failed.";
    throw new IbError(message, res.status === 401 || res.status >= 500 ? 502 : res.status);
  }
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    console.error("InternBridge returned an invalid response.");
    throw new IbError(submittingApplication ? uncertainApplication : "The opportunities service returned an invalid response.", 502);
  }
  if (isRead) rememberRead(path, payload);
  return parsed.data;
}

export async function listOpportunities(query: { q?: string; type?: string; workMode?: string; page: number; limit: number }) {
  const p = new URLSearchParams({ page: String(query.page), limit: String(query.limit) });
  if (query.q) p.set("q", query.q);
  if (query.type) p.set("type", query.type);
  if (query.workMode) p.set("workMode", query.workMode);
  return ib(`/opportunities?${p}`, z.object({
    data: z.array(opportunitySchema),
    meta: z.object({ page: z.number(), limit: z.number(), total: z.number() }),
  }));
}

export async function getOpportunity(id: number) {
  return (await ib(`/opportunities/${id}`, z.object({ data: opportunitySchema }))).data;
}

export async function listApplications(studentId: string) {
  return (await ib(`/applications?studentId=${encodeURIComponent(studentId)}`, z.object({ data: z.array(applicationSchema) }))).data;
}

export const toExternalId = (studentId: string) => studentId.toLowerCase().replace(/[^\w.-]/g, "-").slice(0, 100);

/** Builds the profile InternBridge may see. Academic data is included only with the student's sharing consent. */
export async function buildStudentPayload(userId: string, studentId: string) {
  await connectToDatabase();
  const { StudentProfessionalProfile, AcademicRecord } = await import("@/lib/phase1-models");
  const [user, profile] = await Promise.all([
    User.findOne({ _id: userId, studentId, role: "student", status: "active" }).select("name email program department year").lean(),
    StudentProfessionalProfile.findOne({ studentId }).lean(),
  ]);
  if (!user) return null;
  const share = profile?.academicInfo?.shareImportedAcademic === true;
  const record = share
    ? await AcademicRecord.findOne({ studentId, verificationDate: { $type: "date", $lte: new Date() } })
        .select("cumulativeAverage courseRecords").lean()
    : null;
  const ca = record?.cumulativeAverage;
  const grad = profile?.academicInfo?.expectedGraduation;
  const year = Number(user.year);
  const student = {
    name: user.name,
    email: user.email,
    university: "University of Zambia",
    major: user.program || user.department || null,
    // InternBridge uses a 4.0 scale; the campus cumulative average is out of 5.
    gpa: typeof ca === "number" && Number.isFinite(ca) ? Math.round((ca * 4 / 5) * 100) / 100 : null,
    graduationYear: grad instanceof Date ? grad.getUTCFullYear() : null,
    level: Number.isFinite(year) && year > 0 ? `Year ${year}` : null,
    skills: (profile?.skills ?? []).map(s => s.name).filter((n): n is string => typeof n === "string" && !!n.trim()),
    bio: profile?.professionalProfile?.bio || null,
  };
  const performance = (record?.courseRecords ?? [])
    .filter(c => typeof c.marks === "number" && c.marks >= 0 && c.marks <= 100 && (c.courseName || c.courseCode))
    .slice(0, 100)
    .map(c => ({ kind: "course", title: String(c.courseName || c.courseCode).slice(0, 160), score: c.marks as number, note: c.semester ? String(c.semester) : undefined }));
  return { student, performance, shared: share };
}

/** Pushes the profile (and, with consent, course performance) so recruiters can rate the student. */
export async function syncStudent(userId: string, studentId: string) {
  const payload = await buildStudentPayload(userId, studentId);
  if (!payload) throw new IbError("Active student account required.", 403);
  const externalId = toExternalId(studentId);
  const profile = await ib(`/students/${encodeURIComponent(externalId)}`, z.object({ data: z.object({ rating: z.number() }) }), {
    method: "PUT", body: JSON.stringify(payload.student),
  });
  let rating = profile.data.rating;
  if (payload.performance.length) {
    const performance = await ib(`/students/${encodeURIComponent(externalId)}/performance`, z.object({ data: z.object({ rating: z.number() }) }), {
      method: "POST", body: JSON.stringify({ records: payload.performance }),
    });
    rating = performance.data.rating;
  }
  return { rating, shared: payload.shared, records: payload.performance.length };
}

export async function submitApplication(userId: string, studentId: string, opportunityId: number, coverNote: string | null) {
  const payload = await buildStudentPayload(userId, studentId);
  if (!payload) throw new IbError("Active student account required.", 403);
  const externalId = toExternalId(studentId);
  const result = await ib("/applications", z.object({ data: z.object({ id: z.number(), status: z.string() }) }), {
    method: "POST",
    body: JSON.stringify({ opportunityId, studentId: externalId, student: payload.student, coverNote }),
  });
  let performanceSyncFailed = false;
  if (payload.performance.length) {
    try {
      await ib(`/students/${encodeURIComponent(externalId)}/performance`, z.object({ data: z.object({ rating: z.number() }) }), {
        method: "POST", body: JSON.stringify({ records: payload.performance }),
      });
    } catch (error) {
      console.error("InternBridge performance sync failed after application:", error instanceof Error ? error.message : "UnknownError");
      performanceSyncFailed = true;
    }
  }
  return { application: result.data, performanceSyncFailed };
}
