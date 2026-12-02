import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { STUDENT_SESSION_COOKIE } from "@/lib/session-cookie";

const PUBLIC_PAGES = ["/", "/login", "/employer/login", "/contact", "/navigation"];
const PUBLIC_API_PREFIXES = ["/api/auth", "/api/register", "/api/programmes", "/api/locations", "/api/route", "/api/sponsorships", "/api/commerce/callback", "/api/commerce/catalog"];

function isPublic(pathname: string) {
  if (PUBLIC_PAGES.includes(pathname)) return true;
  if (pathname === "/api/jobs/interview-reminders") return true;
  return PUBLIC_API_PREFIXES.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/** Restricts student and employer sessions to their respective workspaces. */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (isPublic(pathname)) return NextResponse.next();

  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET,
    cookieName: STUDENT_SESSION_COOKIE,
  });
  if (pathname === "/recruit" || pathname.startsWith("/recruit/")) {
    return NextResponse.redirect(new URL(token?.role === "employer" ? "/employer" : "/employer/login", request.url));
  }
  if (token && (token.role ?? "student") === "student") return NextResponse.next();
  if (token?.role === "employer" &&
      (pathname === "/employer" || pathname.startsWith("/employer/") ||
       pathname === "/api/employer" || pathname.startsWith("/api/employer/") ||
       (pathname === "/api/training" && (request.method === "GET" || request.method === "POST")) ||
       (pathname === "/api/alumni/referrals/employer" && request.method === "GET") ||
       (pathname === "/api/recruit/applications" && request.method === "GET") ||
       (/^\/api\/applications\/[a-f\d]{24}\/pipeline$/i.test(pathname) && request.method === "POST") ||
       (/^\/api\/applications\/[a-f\d]{24}$/i.test(pathname) && request.method === "PATCH"))) return NextResponse.next();

  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Please sign in to continue." }, { status: 401 });
  const login = new URL("/login", request.url);
  login.searchParams.set("callbackUrl", `${pathname}${search}`);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|images/|sw.js|workbox-|fallback-|manifest.json|offline.html|.*\\.(?:png|jpg|jpeg|svg|webp|avif|ico|js|json|txt|xml|webmanifest)$).*)",
  ],
};
