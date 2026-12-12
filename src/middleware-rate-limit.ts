// ===========================
// Rate Limiting Middleware Integration
// ===========================

import { NextRequest, NextResponse } from 'next/server';
import { 
  authRateLimiter, 
  apiRateLimiter, 
  searchRateLimiter, 
  mutationRateLimiter,
  loginRateLimiter 
} from '@/lib/rate-limit';

// ===========================
// Rate Limiting Middleware
// ===========================

export async function rateLimitMiddleware(request: NextRequest): Promise<NextResponse | null> {
  const { pathname } = request.nextUrl;
  const method = request.method;

  // Skip rate limiting for static assets and Next.js internals
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/static/') ||
    pathname === '/favicon.ico' ||
    pathname.startsWith('/robots.txt') ||
    pathname.startsWith('/sitemap.xml') ||
    pathname.startsWith('/site.webmanifest')
  ) {
    return null;
  }

  // Apply different rate limiters based on path and method
  
  // Auth endpoints - strict rate limiting
  if (pathname.startsWith('/api/auth/') || pathname === '/login' || pathname === '/forgot-password') {
    if (pathname.includes('/login') || pathname.includes('/signin')) {
      return await loginRateLimiter(request);
    }
    return await authRateLimiter(request);
  }

  // Search endpoints
  if (pathname.includes('/search') || pathname.includes('/api/search')) {
    return await searchRateLimiter(request);
  }

  // Mutation endpoints (POST, PUT, PATCH, DELETE)
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    if (pathname.startsWith('/api/')) {
      return await mutationRateLimiter(request);
    }
  }

  // General API rate limiting
  if (pathname.startsWith('/api/')) {
    return await apiRateLimiter(request);
  }

  // Login page
  if (pathname === '/login' || pathname === '/forgot-password') {
    return await loginRateLimiter(request);
  }

  return null;
}

// ===========================
// Rate Limit Headers Helper
// ===========================

export function addRateLimitHeaders(
  response: NextResponse,
  limit: number,
  remaining: number,
  resetTime: number
): NextResponse {
  response.headers.set('X-RateLimit-Limit', limit.toString());
  response.headers.set('X-RateLimit-Remaining', remaining.toString());
  response.headers.set('X-RateLimit-Reset', Math.ceil(resetTime / 1000).toString());
  return response;
}

// ===========================
// IP-based Rate Limiting (for edge)
// ===========================

export function getClientIP(request: NextRequest): string {
  // Check various headers for real IP
  const forwarded = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');
  const cfConnectingIp = request.headers.get('cf-connecting-ip');
  
  if (cfConnectingIp) return cfConnectingIp;
  if (realIp) return realIp;
  if (forwarded) return forwarded.split(',')[0].trim();
  
  // Fallback to a default
  return 'unknown';
}

// ===========================
// Rate Limit Response Helpers
// ===========================

export function createRateLimitResponse(
  message: string,
  retryAfter: number,
  limit: number,
  resetTime: number
): NextResponse {
  return NextResponse.json(
    { 
      error: 'Too Many Requests',
      message,
      retryAfter,
    },
    { 
      status: 429,
      headers: {
        'Retry-After': retryAfter.toString(),
        'X-RateLimit-Limit': '0',
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': Math.ceil(Date.now() / 1000 + retryAfter).toString(),
      },
    }
  );
}