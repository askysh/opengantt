import "server-only";
import { WorkOS } from "@workos-inc/node";
import { withAuth, getSignInUrl, getSignUpUrl } from "@workos-inc/authkit-nextjs";
import { eq } from "drizzle-orm";
import { getDb, users } from "@opengantt/db";

let cached: WorkOS | null = null;
export function workos(): WorkOS {
  if (cached) return cached;
  const key = process.env.WORKOS_API_KEY;
  if (!key) throw new Error("WORKOS_API_KEY is not set");
  cached = new WorkOS(key, { clientId: process.env.WORKOS_CLIENT_ID });
  return cached;
}

export { withAuth, getSignInUrl, getSignUpUrl };

export interface AppUser {
  id: string;
  workosUserId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  onboarded: boolean;
}

/**
 * Look up (or create) the local user row mirroring the WorkOS session.
 * Returns null when there is no active session.
 */
export async function getCurrentUser(): Promise<AppUser | null> {
  const auth = await withAuth();
  if (!auth.user) return null;
  const db = getDb();
  const existing = await db.select().from(users).where(eq(users.workosUserId, auth.user.id)).limit(1);
  if (existing[0]) {
    return {
      id: existing[0].id,
      workosUserId: existing[0].workosUserId,
      email: existing[0].email,
      firstName: existing[0].firstName,
      lastName: existing[0].lastName,
      avatarUrl: existing[0].avatarUrl,
      onboarded: existing[0].onboarded
    };
  }
  const inserted = await db
    .insert(users)
    .values({
      workosUserId: auth.user.id,
      email: auth.user.email,
      firstName: auth.user.firstName ?? null,
      lastName: auth.user.lastName ?? null,
      avatarUrl: auth.user.profilePictureUrl ?? null,
      onboarded: false
    })
    .returning();
  const row = inserted[0];
  return {
    id: row.id,
    workosUserId: row.workosUserId,
    email: row.email,
    firstName: row.firstName,
    lastName: row.lastName,
    avatarUrl: row.avatarUrl,
    onboarded: row.onboarded
  };
}

export async function requireUser(): Promise<AppUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not authenticated");
  return user;
}

export function userInitials(user: AppUser): string {
  const first = (user.firstName ?? "").trim();
  const last = (user.lastName ?? "").trim();
  if (first || last) return `${first[0] ?? ""}${last[0] ?? ""}`.toUpperCase() || "?";
  const email = user.email.split("@")[0] ?? "";
  return (email[0] ?? "?").toUpperCase();
}

export function userDisplayName(user: AppUser): string {
  const first = (user.firstName ?? "").trim();
  const last = (user.lastName ?? "").trim();
  const full = `${first} ${last}`.trim();
  return full || user.email;
}
