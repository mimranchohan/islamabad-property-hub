import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export async function middleware(req: NextRequest) {
  const { nextUrl } = req;
  const token = await getToken({
    req,
    secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
    cookieName: "next-auth.session-token",
  });

  const isLoggedIn = !!token;
  const role = token?.role as string | undefined;

  const path = nextUrl.pathname;

  const isLoginPage = path === "/login";
  const isAdminPage = path.startsWith("/admin");
  const isAgentPage = path.startsWith("/agent");
  const isApiAuth = path.startsWith("/api/auth");
  const isHealthCheck = path === "/api/health";

  // Always allow auth API & healthcheck routes
  if (isApiAuth || isHealthCheck) return NextResponse.next();

  // Logged in → redirect away from login
  if (isLoggedIn && isLoginPage) {
    const dest = role === "ADMIN" ? "/admin" : "/agent";
    return NextResponse.redirect(new URL(dest, req.url));
  }

  // Not logged in → send protected routes to login (public "/" stays open)
  if (!isLoggedIn && (isAdminPage || isAgentPage)) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // Wrong role redirects
  if (isAdminPage && role !== "ADMIN") {
    return NextResponse.redirect(new URL("/agent", req.url));
  }
  if (isAgentPage && role === "ADMIN") {
    return NextResponse.redirect(new URL("/admin", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)",
  ],
};
