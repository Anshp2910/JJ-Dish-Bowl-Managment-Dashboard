import type { NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { users } from "../db/schema";
import bcrypt from "bcryptjs";

// Simple in-memory rate limiter to slow down brute-force attempts
const signInAttemptStore = new Map<string, { count: number; resetTime: number }>();

const SIGN_IN_MAX_ATTEMPTS = 5;
const SIGN_IN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

function isSignInRateLimited(ip: string): boolean {
  const now = Date.now();
  const record = signInAttemptStore.get(ip);

  if (!record || now > record.resetTime) {
    signInAttemptStore.set(ip, { count: 1, resetTime: now + SIGN_IN_WINDOW_MS });
    return false;
  }

  if (record.count >= SIGN_IN_MAX_ATTEMPTS) {
    return true;
  }

  record.count++;
  return false;
}

function getClientIp(request: Request | { headers?: Headers | ((value: string) => string | null) } | undefined): string {
  if (!request) return "unknown";
  // Handle both Headers object and function that returns Headers
  const getHeader = (name: string): string | null => {
    if (request instanceof Request) {
      return request.headers.get(name);
    }
    if (typeof request.headers === "function") {
      const h = request.headers;
      if (h instanceof Headers) {
        return h.get(name);
      }
      return null;
    }
    if (request.headers instanceof Headers) {
      return request.headers.get(name);
    }
    return null;
  };
  const forwarded = getHeader("x-forwarded-for");
  const realIp = getHeader("x-real-ip");
  if (forwarded) return forwarded.split(",")[0].trim();
  if (realIp) return realIp.trim();
  return "unknown";
}

declare module "next-auth" {
  interface User {
    id: string;
    role: "ADMIN" | "MANAGER" | "STAFF";
  }
  interface Session {
    user: {
      id: string;
      email?: string | null;
      name?: string | null;
      role: "ADMIN" | "MANAGER" | "STAFF";
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: "ADMIN" | "MANAGER" | "STAFF";
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Invalid credentials");
        }

        // Rate limit sign-in attempts by IP to slow brute-force attacks
        const ip = getClientIp(req?.headers ?? new Request("about:blank"));
        if (isSignInRateLimited(ip)) {
          throw new Error("Too many sign-in attempts. Please try again later.");
        }

        let user: {
          id: number;
          email: string;
          password: string;
          name: string | null;
          role: string;
          createdAt: Date;
          updatedAt: Date;
        }[];
        try {
          user = await db
            .select()
            .from(users)
            .where(eq(users.email, credentials.email as string))
            .limit(1);
        } catch (error) {
          console.error("Failed to look up user during sign-in:", error);
          throw new Error("CredentialsSignin");
        }

        if (!user[0] || !user[0].password) {
          throw new Error("Invalid credentials");
        }

        const isCorrect = await bcrypt.compare(
          credentials.password as string,
          user[0].password,
        );

        if (!isCorrect) {
          throw new Error("Invalid credentials");
        }

        return {
          id: user[0].id.toString(),
          email: user[0].email,
          name: user[0].name,
          role: user[0].role as "ADMIN" | "MANAGER" | "STAFF",
        };
      },
    }),
  ],
  pages: {
    signIn: "/auth/signin",
    error: "/auth/signin",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as "ADMIN" | "MANAGER" | "STAFF";
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
};