// ===========================
// Rate Limiting Middleware
// ===========================

import { NextRequest, NextResponse } from 'next/server';

// In-memory store for rate limiting (use Redis in production)
interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

const rateLimitStore: RateLimitStore = {};

// Clean up expired entries periodically
setInterval(() => {
  const now = Date.now();
  for (const key of Object.keys(rateLimitStore)) {
    if (rateLimitStore[key].resetTime < now) {
      delete rateLimitStore[key];
    }
  }
}, 60000); // Clean every minute

// ===========================
// Rate Limit Configuration
// ===========================

export interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Maximum requests per window
  keyPrefix?: string; // Prefix for the rate limit key
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
  handler?: (req: NextRequest) => NextResponse;
}

const defaultConfig: RateLimitConfig = {
  windowMs: 60000, // 1 minute
  maxRequests: 100, // 100 requests per minute
  keyPrefix: 'api',
};

// ===========================
// Rate Limiter Functions
// ===========================

export function createRateLimiter(config: Partial<RateLimitConfig> = {}) {
  const finalConfig = { ...defaultConfig, ...config };
  
  return async function rateLimiter(request: NextRequest): Promise<NextResponse | null> {
    const key = `${finalConfig.keyPrefix}:${getClientIdentifier(request)}`;
    const now = Date.now();
    const windowMs = finalConfig.windowMs;
    
    // Initialize or get existing record
    if (!rateLimitStore[key] || rateLimitStore[key].resetTime < now) {
      rateLimitStore[key] = {
        count: 0,
        resetTime: now + windowMs,
      };
    }
    
    const record = rateLimitStore[key];
    
    // Check if limit exceeded
    if (record.count >= finalConfig.maxRequests) {
      const resetTime = Math.ceil((record.resetTime - now) / 1000);
      
      const response = finalConfig.handler 
        ? finalConfig.handler(new NextRequest(request.url, { method: request.method }))
        : NextResponse.json(
            { 
              error: 'Too Many Requests',
              message: `Rate limit exceeded. Try again in ${resetTime} seconds.`,
              retryAfter: resetTime,
            },
            { 
              status: 429,
              headers: {
                'Retry-After': resetTime.toString(),
                'X-RateLimit-Limit': finalConfig.maxRequests.toString(),
                'X-RateLimit-Remaining': '0',
                'X-RateLimit-Reset': Math.ceil(record.resetTime / 1000).toString(),
              },
            }
          );
      
      return response;
    }
    
    // Increment counter
    record.count++;
    
    // Add rate limit headers to response
    const response = NextResponse.next();
    response.headers.set('X-RateLimit-Limit', finalConfig.maxRequests.toString());
    response.headers.set('X-RateLimit-Remaining', (finalConfig.maxRequests - record.count).toString());
    response.headers.set('X-RateLimit-Reset', Math.ceil(record.resetTime / 1000).toString());
    
    return null; // Continue to next middleware
  };
}

// ===========================
// Predefined Rate Limiters
// ===========================

// Strict rate limiter for auth endpoints
export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 5, // 5 attempts per 15 minutes
  keyPrefix: 'auth',
});

// API rate limiter
export const apiRateLimiter = createRateLimiter({
  windowMs: 60000, // 1 minute
  maxRequests: 100,
  keyPrefix: 'api',
});

// Search rate limiter
export const searchRateLimiter = createRateLimiter({
  windowMs: 60000, // 1 minute
  maxRequests: 30,
  keyPrefix: 'search',
});

// Mutation rate limiter (POST, PUT, DELETE)
export const mutationRateLimiter = createRateLimiter({
  windowMs: 60000, // 1 minute
  maxRequests: 20,
  keyPrefix: 'mutation',
});

// Login rate limiter
export const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 5,
  keyPrefix: 'login',
});

// ===========================
// Helper Functions
// ===========================

function getClientIdentifier(request: NextRequest): string {
  // Try to get real IP from headers
  const forwarded = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');
  const cfConnectingIp = request.headers.get('cf-connecting-ip');
  
  if (cfConnectingIp) return cfConnectingIp;
  if (realIp) return realIp;
  if (forwarded) return forwarded.split(',')[0].trim();
  
  // Fallback to a hash of user agent + accept language
  const userAgent = request.headers.get('user-agent') || '';
  const acceptLanguage = request.headers.get('accept-language') || '';
  return hashString(`${userAgent}|${acceptLanguage}`);
}

function hashString(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(36);
}

// ===========================
// Rate Limit Middleware Wrapper
// ===========================

export function withRateLimit(
  handler: (req: NextRequest) => Promise<NextResponse>,
  rateLimiter: (req: NextRequest) => Promise<NextResponse | null>
) {
  return async function (request: NextRequest): Promise<NextResponse> {
    const rateLimitResponse = await rateLimiter(request);
    if (rateLimitResponse) {
      return rateLimitResponse;
    }
    return handler(request);
  };
}

// ===========================
// Redis-based Rate Limiter (for production)
// ===========================

/*
// Use this in production with Redis
import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

export async function redisRateLimiter(
  request: NextRequest,
  config: { windowMs: number; maxRequests: number; keyPrefix: string }
): Promise<NextResponse | null> {
  const key = `${config.keyPrefix}:${getClientIdentifier(request)}`;
  const now = Date.now();
  const windowMs = config.windowMs;
  
  const key = `ratelimit:${config.keyPrefix}:${getClientIdentifier(request)}`;
  const current = await redis.incr(key);
  
  if (current === 1) {
    await redis.pexpire(key, windowMs);
  }
  
  if (current > config.maxRequests) {
    const ttl = await redis.pttl(key);
    return NextResponse.json(
      { error: 'Too Many Requests', retryAfter: Math.ceil(ttl / 1000) },
      { 
        status: 429,
        headers: {
          'Retry-After': Math.ceil(ttl / 1000).toString(),
          'X-RateLimit-Limit': config.maxRequests.toString(),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': Math.ceil((Date.now() + ttl) / 1000).toString(),
        },
      }
    );
  }
  
  return null;
}
*/