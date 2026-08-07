import { NextResponse } from "next/server";
import { z } from "zod";
import { requireProfile } from "@/lib/auth/current-user";
import { createRoom, listPublicRooms } from "@/lib/rooms/rooms";
import { GAME_IDS } from "@/lib/db/schema";
import { rateLimit } from "@/lib/security/rate-limit";

const gameEnum = z.enum(GAME_IDS);

const createSchema = z.object({
  name: z.string().min(1).max(40),
  game: gameEnum,
  isPublic: z.boolean().default(false),
  maxPlayers: z.number().int().min(2).max(9),
  turnTimerSeconds: z.number().int().min(15).max(120).default(30),
  aiSeatsAllowed: z.boolean().default(true),
  spectatorsAllowed: z.boolean().default(true),
  theme: z.string().default("classic-green"),
});

export async function GET(req: Request) {
  const url = new URL(req.url);
  const game = url.searchParams.get("game");
  const rooms = await listPublicRooms(game ? gameEnum.parse(game) : undefined);
  return NextResponse.json({ rooms });
}

export async function POST(req: Request) {
  const profile = await requireProfile();

  if (!rateLimit(`create-room:${profile.id}`, 15, 60_000)) {
    return NextResponse.json({ error: "Too many rooms created, slow down." }, { status: 429 });
  }

  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid room" }, { status: 400 });
  }

  const room = await createRoom({ hostUserId: profile.id, ...parsed.data });
  return NextResponse.json({ room });
}
