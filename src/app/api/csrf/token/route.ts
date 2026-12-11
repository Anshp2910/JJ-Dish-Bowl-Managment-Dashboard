import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET() {
  const token = crypto.randomUUID();
  const cookieStore = await cookies();
  cookieStore.set("csrf_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
  return NextResponse.json({ csrfToken: token });
}
