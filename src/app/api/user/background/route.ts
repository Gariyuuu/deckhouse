import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { put, del } from "@vercel/blob";
import { z } from "zod";
import { requireProfile } from "@/lib/auth/current-user";
import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import { rateLimit } from "@/lib/security/rate-limit";

const MAX_BYTES = 4 * 1024 * 1024; // 4MB — comfortably under Vercel's serverless request body limit
const ALLOWED_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export async function POST(req: Request) {
  const profile = await requireProfile();

  if (!rateLimit(`bg-upload:${profile.id}`, 10, 60_000)) {
    return NextResponse.json({ error: "Too many uploads, slow down." }, { status: 429 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const ext = ALLOWED_TYPES[file.type];
  if (!ext) {
    return NextResponse.json({ error: "Only PNG, JPEG, or WebP images are allowed" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Image must be under 4MB" }, { status: 400 });
  }

  // Best-effort cleanup of the previous upload so old files don't pile up in the blob store.
  const existing = await db.query.users.findFirst({
    where: eq(users.id, profile.id),
    columns: { customBackgroundUrl: true },
  });
  if (existing?.customBackgroundUrl) {
    await del(existing.customBackgroundUrl).catch(() => {});
  }

  const blob = await put(`backgrounds/${profile.id}.${ext}`, file, {
    access: "public",
    addRandomSuffix: true,
  });

  await db
    .update(users)
    .set({ customBackgroundUrl: blob.url, useCustomBackground: true, updatedAt: new Date() })
    .where(eq(users.id, profile.id));

  return NextResponse.json({ ok: true, url: blob.url });
}

const toggleSchema = z.object({ useCustomBackground: z.boolean() });

export async function PATCH(req: Request) {
  const profile = await requireProfile();
  const parsed = toggleSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  await db
    .update(users)
    .set({ useCustomBackground: parsed.data.useCustomBackground, updatedAt: new Date() })
    .where(eq(users.id, profile.id));

  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const profile = await requireProfile();

  const existing = await db.query.users.findFirst({
    where: eq(users.id, profile.id),
    columns: { customBackgroundUrl: true },
  });
  if (existing?.customBackgroundUrl) {
    await del(existing.customBackgroundUrl).catch(() => {});
  }

  await db
    .update(users)
    .set({ customBackgroundUrl: null, useCustomBackground: false, updatedAt: new Date() })
    .where(eq(users.id, profile.id));

  return NextResponse.json({ ok: true });
}
