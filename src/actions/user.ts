"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { db } from "@/lib/db";
import { users } from "../../db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const updateProfileSchema = z.object({
  name: z.string().min(1, "Name is required").max(100).optional(),
  email: z.string().email("Enter a valid email address").max(255).optional(),
});

export async function getCurrentUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return { ok: false, error: "Unauthorized" as const };
  }
  const user = await db
    .select()
    .from(users)
    .where(eq(users.id, Number(session.user.id)))
    .limit(1);
  if (!user[0]) {
    return { ok: false, error: "User not found" as const };
  }
  return {
    ok: true,
    user: {
      id: user[0].id,
      name: user[0].name ?? "",
      email: user[0].email,
      role: user[0].role,
    },
  };
}

export async function updateProfile(
  input: { name?: string; email?: string }
): Promise<{ ok: boolean; error?: string }> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return { ok: false, error: "Unauthorized" };
    }

    const parsed = updateProfileSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues.map((i) => i.message).join(", "),
      };
    }

    await db
      .update(users)
      .set({
        name: parsed.data.name ?? undefined,
        email: parsed.data.email ?? undefined,
        updatedAt: new Date(),
      })
      .where(eq(users.id, Number(session.user.id)));

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Update failed",
    };
  }
}
