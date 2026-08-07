import { NextResponse } from "next/server";
import { requireProfile } from "@/lib/auth/current-user";
import { createRoom } from "@/lib/rooms/rooms";
import { ensureTable } from "@/lib/games/blackjack/table-service";

/** One-click solo Blackjack table against the dealer. */
export async function POST() {
  const profile = await requireProfile();

  const room = await createRoom({
    hostUserId: profile.id,
    name: `${profile.displayName}'s Table`,
    game: "blackjack",
    isPublic: false,
    maxPlayers: 1,
    turnTimerSeconds: 30,
    aiSeatsAllowed: false,
    spectatorsAllowed: false,
    theme: "classic-green",
  });

  await ensureTable(room.id);

  return NextResponse.json({ code: room.code });
}
