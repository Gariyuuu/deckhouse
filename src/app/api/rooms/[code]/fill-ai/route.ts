import { NextResponse } from "next/server";
import { requireProfile } from "@/lib/auth/current-user";
import { fillAiSeats, getRoomByCode, getRoomMembers } from "@/lib/rooms/rooms";
import { publishRoomUpdate } from "@/lib/realtime/ably-server";

export async function POST(_req: Request, ctx: RouteContext<"/api/rooms/[code]/fill-ai">) {
  const profile = await requireProfile();
  const { code } = await ctx.params;
  const room = await getRoomByCode(code);
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  if (room.hostUserId !== profile.id) {
    return NextResponse.json({ error: "Only the host can add AI players" }, { status: 403 });
  }

  await fillAiSeats(room.id);
  await publishRoomUpdate(room.code, "members");
  const members = await getRoomMembers(room.id);
  return NextResponse.json({ members });
}
