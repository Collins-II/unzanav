import { BookingPolicyError } from "@/lib/bookings";
import { getPortalConfig, portalRequest } from "@/lib/portal";
import { activeCampusStudent } from "@/lib/admin-campus-data";
import Booking from "@/lib/database/models/Booking";
import "@/lib/database/models/Room";

export type CentralBooking = {
  _id: string;
  room: { name?: string; code?: string } | null;
  purpose: string;
  title?: string;
  attendees: number;
  tutorialGroup?: { groupName: string; courseCode: string; topic: string; leaderName: string };
  conversation?: string | null;
  startTime: string;
  endTime: string;
  status: string;
  cancellationReason?: string;
};

export function requestAdminBookings(studentId: string | undefined, method: "GET"): Promise<{ bookings: CentralBooking[] }>;
export function requestAdminBookings(
  studentId: string | undefined, method: "POST" | "PATCH", body?: Record<string, unknown>, id?: string
): Promise<{ booking: CentralBooking }>;
export async function requestAdminBookings(
  studentId: string | undefined,
  method: "GET" | "POST" | "PATCH",
  body?: Record<string, unknown>,
  id?: string
): Promise<{ bookings: CentralBooking[] } | { booking: CentralBooking }> {
  if (!studentId) throw new BookingPolicyError("Please sign in again with your student ID.", 401);
  if (method === "GET") {
    const student = await activeCampusStudent(studentId);
    if (!student) throw new BookingPolicyError("Your student account is not active in central administration. Contact Student Services to have it registered or activated.", 404);
    const bookings = await Booking.find({ user: student._id }).populate("room", "name code building").sort({ startTime: -1 }).lean();
    return { bookings: JSON.parse(JSON.stringify(bookings)) as CentralBooking[] };
  }
  if (!getPortalConfig()) throw new BookingPolicyError("Central admin booking integration is not configured.", 503);
  const uncertainWrite = "Could not confirm your booking change. Check My bookings before trying again.";
  let response: Response;
  try {
    response = await portalRequest(`bookings${id ? `/${encodeURIComponent(id)}` : ""}`, {
      method,
      body: { ...body, studentId },
    });
  } catch {
    throw new BookingPolicyError(uncertainWrite, 502);
  }
  let result;
  try {
    result = await response.json();
  } catch {
    throw new BookingPolicyError(uncertainWrite, 502);
  }
  if (!response.ok) {
    if (response.status >= 500) throw new BookingPolicyError(uncertainWrite, 502);
    throw new BookingPolicyError(typeof result?.error === "string" ? result.error : "Central admin could not process this request.", response.status);
  }
  if (!result?.booking?._id) {
    throw new BookingPolicyError(uncertainWrite, 502);
  }
  return result;
}
