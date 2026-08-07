import { NextResponse } from "next/server";
import { z } from "zod";
import { requireProfile } from "@/lib/auth/current-user";
import { sendFriendRequest } from "@/lib/social/friends";
import { rateLimit } from "@/lib/security/rate-limit";

const bodySchema = z.object({ username: z.string().min(1).max(30) });

export async function POST(req: Request) {
  const profile = await requireProfile();

  if (!rateLimit(`friend-request:${profile.id}`, 10, 60_000)) {
    return NextResponse.json({ error: "Too many requests, slow down." }, { status: 429 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid username" }, { status: 400 });
  }

  try {
    const target = await sendFriendRequest(profile.id, parsed.data.username.trim());
    return NextResponse.json({ ok: true, target });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
