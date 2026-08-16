import "server-only";
import { cache } from "react";
import { auth, currentUser as clerkCurrentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db, safeQuery } from "@/lib/db/client";
import { settings, users } from "@/lib/db/schema";

/**
 * Gets (and lazily creates) the Deckhouse profile row for the signed-in Clerk user.
 * This is the ONLY place a profile row should be created — never trust a userId
 * or profile payload sent from the client.
 *
 * Wrapped in React's `cache()` so the root layout and any page/component that
 * also calls this within the same request (e.g. Navbar) share one DB round-trip
 * instead of each re-querying.
 *
 * The whole lookup-or-create flow is wrapped in `safeQuery`: every page that
 * calls this already treats a `null` return as "not signed in" and redirects
 * to /sign-in, so on a Neon hiccup that's the safe fallback -- it degrades to
 * a sign-in redirect instead of a 500 crash.
 */
export const getOrCreateProfile = cache(async () => {
  const { userId: clerkId } = await auth();
  if (!clerkId) return null;

  return safeQuery(async () => {
    const existing = await db.query.users.findFirst({
      where: eq(users.clerkId, clerkId),
    });
    if (existing) return existing;

    const clerkUser = await clerkCurrentUser();
    if (!clerkUser) return null;

    const baseUsername =
      clerkUser.username ??
      clerkUser.emailAddresses[0]?.emailAddress.split("@")[0] ??
      `player${clerkId.slice(-6)}`;

    const username = await ensureUniqueUsername(baseUsername);

    const [created] = await db
      .insert(users)
      .values({
        clerkId,
        username,
        displayName: clerkUser.firstName ?? username,
        avatarUrl: clerkUser.imageUrl,
      })
      .onConflictDoNothing({ target: users.clerkId })
      .returning();

    if (created) return created;

    // Lost a race with a concurrent request creating the same row.
    return db.query.users.findFirst({ where: eq(users.clerkId, clerkId) });
  }, null);
});

async function ensureUniqueUsername(base: string): Promise<string> {
  const sanitized = base.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20) || "player";
  let candidate = sanitized;
  let suffix = 0;
  while (await db.query.users.findFirst({ where: eq(users.username, candidate) })) {
    suffix += 1;
    candidate = `${sanitized}${suffix}`;
  }
  return candidate;
}

/**
 * The "Reduced motion" accessibility setting, read once per request and shared
 * across the root layout (feeds MotionSettingsProvider). Layers on top of, never
 * replaces, the OS-level `prefers-reduced-motion` preference -- this only ever
 * ADDS suppression when true; when false, OS/browser preference still applies
 * via MotionConfig's `reducedMotion="user"` mode.
 */
export const getReducedMotionSetting = cache(async (profileId: string) => {
  return safeQuery(async () => {
    const row = await db.query.settings.findFirst({ where: eq(settings.userId, profileId) });
    return row?.reducedMotion ?? false;
  }, false);
});

export async function requireProfile() {
  const profile = await getOrCreateProfile();
  if (!profile) throw new Error("Not authenticated");
  return profile;
}
