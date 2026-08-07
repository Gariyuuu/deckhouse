import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireProfile } from "@/lib/auth/current-user";
import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import { TABLE_THEMES } from "@/lib/themes/table-themes";

const bodySchema = z.object({
  themeId: z.enum(TABLE_THEMES.map((t) => t.id) as [string, ...string[]]),
});

export async function POST(req: Request) {
  const profile = await requireProfile();
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid theme" }, { status: 400 });
  }

  await db
    .update(users)
    .set({ equippedTableTheme: parsed.data.themeId, updatedAt: new Date() })
    .where(eq(users.id, profile.id));

  return NextResponse.json({ ok: true });
}
