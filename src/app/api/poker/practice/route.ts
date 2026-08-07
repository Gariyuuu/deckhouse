import { NextResponse } from "next/server";
import { requireProfile } from "@/lib/auth/current-user";
import { createRoom, fillAiSeats } from "@/lib/rooms/rooms";
import { startTable } from "@/lib/games/poker/table-service";

/** One-click AI practice table: private room, auto-filled with bots, starts immediately. */
export async function POST() {
  const profile = await requireProfile();

  const room = await createRoom({
    hostUserId: profile.id,
    name: `${profile.displayName}'s Practice Table`,
    game: "poker",
    isPublic: false,
    maxPlayers: 6,
    turnTimerSeconds: 30,
    aiSeatsAllowed: true,
    spectatorsAllowed: false,
    theme: "classic-green",
  });

  await fillAiSeats(room.id);
  await startTable(room.id, room.code);

  return NextResponse.json({ code: room.code });
}
