"use server";

import { cookies } from "next/headers";

// NextAuth v4 JWT session cookie name. Clearing it ends the session on the client.

export async function signOut(): Promise<{ ok: boolean; error?: string }> {
  try {
    const cookieStore = await cookies();
    cookieStore.delete("next-auth.session-token");
    cookieStore.delete("next-auth.callback-url");
    cookieStore.delete("next-auth.csrf-token");
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Sign out failed",
    };
  }
}
