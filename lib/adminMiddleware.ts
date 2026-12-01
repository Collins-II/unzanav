import { type NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

const nextAuthSecret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;

export async function adminMiddleware(request: NextRequest) {
  const token = await getToken({ req: request, secret: nextAuthSecret });

  // If no token, redirect to login
  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Check if user role is admin or moderator (based on path)
  const path = request.nextUrl.pathname;

  if (path.startsWith("/admin")) {
    // For full admin routes, only admins are allowed
    if (token.role !== "admin") {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  if (path.startsWith("/admin/moderation")) {
    // For moderation, admins and moderators are allowed
    if (token.role !== "admin" && token.role !== "moderator") {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return NextResponse.next();
}
