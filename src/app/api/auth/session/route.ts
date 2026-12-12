// ===========================
// Custom Session Check API Route
// ===========================

import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";

const SECRET_KEY = new TextEncoder().encode(process.env.NEXTAUTH_SECRET || "fallback-secret");

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;

    if (!token) {
      return NextResponse.json({ user: null });
    }

    const { payload } = await jwtVerify(token, SECRET_KEY);

    return NextResponse.json({
      user: {
        id: payload.id as string,
        email: payload.email as string,
        name: payload.name as string,
        image: payload.image as string | null,
      },
    });
  } catch (error) {
    return NextResponse.json({ user: null });
  }
}