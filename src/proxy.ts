import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// In-memory rate limiter (per-instance; resets on cold start)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const RATE_LIMIT_MAX_REQUESTS = 10; // 10 login attempts per window per IP

const PROTECTED_ROUTES = [
  "/dashboard",
  "/orders",
  "/inventory",
  "/customers",
  "/analytics",
  "/settings",
];

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  if (forwarded) return forwarded.split(",")[0].trim();
  if (realIp) return realIp.trim();
  return "unknown";
}

function isRateLimited(ip: string): { limited: boolean; remaining: number } {
  const now = Date.now();
  const record = rateLimitStore.get(ip);

  if (!record || now > record.resetTime) {
    rateLimitStore.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return { limited: false, remaining: RATE_LIMIT_MAX_REQUESTS - 1 };
  }

  if (record.count >= RATE_LIMIT_MAX_REQUESTS) {
    return { limited: true, remaining: 0 };
  }

  record.count++;
  return { limited: false, remaining: RATE_LIMIT_MAX_REQUESTS - record.count };
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Rate limit credential submission only. A single sign-in needs several
  // /api/auth requests (csrf, providers, session, callback), and the sign-in
  // page itself must stay reachable - limiting those locks users out of the
  // form they need in order to authenticate.
  if (pathname === "/api/auth/callback/credentials") {
    const ip = getClientIp(request);
    const result = isRateLimited(ip);

    if (result.limited) {
      return new Response(
        JSON.stringify({ error: "Too many requests. Please try again later." }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": Math.ceil(
              (rateLimitStore.get(ip)!.resetTime - Date.now()) / 1000
            ).toString(),
          },
        }
      );
    }
  }

  // Session gate: protect app routes and redirect authenticated users away from sign-in.
  // next-auth v4 names the cookie differently on HTTPS deployments
  // ("__Secure-next-auth.session-token"), so check both names.
  const sessionToken =
    request.cookies.get("next-auth.session-token")?.value ??
    request.cookies.get("__Secure-next-auth.session-token")?.value;
  const isSignIn = pathname === "/auth/signin";
  const isProtected = PROTECTED_ROUTES.some((r) => pathname === r || pathname.startsWith(r + "/"));

  if (isProtected && !sessionToken) {
    const signInUrl = new URL("/auth/signin", request.url);
    signInUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(signInUrl);
  }

  if (isSignIn && sessionToken) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard",
    "/orders",
    "/inventory",
    "/customers",
    "/analytics",
    "/settings",
    "/auth/signin",
    "/api/auth/callback/credentials",
  ],
};
