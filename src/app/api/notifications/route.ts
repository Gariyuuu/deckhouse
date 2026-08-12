import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { requireProfile } from "@/lib/auth/current-user";
import { db, safeQuery } from "@/lib/db/client";
import { notifications } from "@/lib/db/schema";

export async function GET() {
  const profile = await requireProfile();
  const rows = await safeQuery(
    () =>
      db.query.notifications.findMany({
        where: eq(notifications.userId, profile.id),
        orderBy: desc(notifications.createdAt),
        limit: 30,
      }),
    [],
  );
  return NextResponse.json({ notifications: rows });
}
