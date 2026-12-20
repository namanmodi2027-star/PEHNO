import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import type { Role, User } from "@/lib/types";

// DEV LOGIN. The cookie holds the userId plus a signature (HMAC) made with
// SESSION_SECRET, so nobody can edit the cookie to become another user.
// On AWS this is replaced by Cognito (real email/password + verification).

const COOKIE = "pehno_session";

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET is missing. Copy .env.example to .env.local.");
  return s;
}

const sign = (value: string) => createHmac("sha256", secret()).update(value).digest("hex");

export async function startSession(userId: string) {
  (await cookies()).set(COOKIE, `${userId}.${sign(userId)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function currentUser(): Promise<User | undefined> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return undefined;
  const [userId, sig] = raw.split(".");
  const expected = sign(userId);
  if (!sig || sig.length !== expected.length) return undefined;
  if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return undefined;
  return db.get("users", userId);
}

// Use at the top of a page or action: sends people to /login if they aren't
// signed in with the right role.
export async function requireUser(role: Role): Promise<User> {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.role !== role) redirect(user.role === "brand" ? "/brand" : "/creator");
  return user;
}
