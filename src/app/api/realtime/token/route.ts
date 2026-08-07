import { NextResponse } from "next/server";
import { z } from "zod";
import { requireProfile } from "@/lib/auth/current-user";
import { createTokenRequestForRoom } from "@/lib/realtime/ably-server";

const bodySchema = z.object({ roomCode: z.string().min(4).max(8) });

export async function POST(req: Request) {
  const profile = await requireProfile();
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid room code" }, { status: 400 });
  }

  try {
    const tokenRequest = await createTokenRequestForRoom(parsed.data.roomCode, profile.id);
    return NextResponse.json(tokenRequest);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 503 });
  }
}
