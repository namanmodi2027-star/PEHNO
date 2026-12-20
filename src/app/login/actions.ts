"use server";

import { redirect } from "next/navigation";
import { endSession, startSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { newId, now } from "@/lib/ids";
import type { Role } from "@/lib/types";

export type FormState = { error?: string };

// DEV LOGIN: typing a handle signs you in as that user (creating it if new).
// There's no password yet — Cognito adds real accounts when we go to AWS.
export async function devLogin(_prev: FormState, form: FormData): Promise<FormState> {
  const role = form.get("role") as Role;
  const handle = String(form.get("handle") ?? "")
    .trim()
    .toLowerCase()
    .replace(/^@/, "");
  const displayName = String(form.get("displayName") ?? "").trim();

  if (role !== "creator" && role !== "brand") return { error: "Pick creator or brand." };
  if (!/^[a-z0-9._]{3,30}$/.test(handle)) return { error: "Handle: 3–30 letters, numbers, dots or underscores." };

  const [existing] = await db.findBy("users", "handle", handle);
  if (existing && existing.role !== role) {
    return { error: `@${handle} is already a ${existing.role} account.` };
  }

  let userId = existing?.userId;
  if (!userId) {
    userId = newId();
    await db.put("users", {
      userId,
      role,
      handle,
      displayName: displayName || handle,
      brandName: role === "brand" ? displayName || handle : undefined,
      createdAt: now(),
    });
  }

  await startSession(userId);
  redirect(`/${role}`);
}

export async function logout() {
  await endSession();
  redirect("/");
}
