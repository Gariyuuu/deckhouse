import { NextResponse } from "next/server";
import { requireProfile } from "@/lib/auth/current-user";
import { getRoomByCode, joinRoom } from "@/lib/rooms/rooms";
import { publishRoomUpdate } from "@/lib/realtime/ably-server";

export async function POST(_req: Request, ctx: RouteContext<"/api/rooms/[code]/join">) {
  const profile = await requireProfile();
  const { code } = await ctx.params;
  const room = await getRoomByCode(code);
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });

  try {
    await joinRoom(room.id, profile.id);
    await publishRoomUpdate(room.code, "members");
    return NextResponse.json({ ok: true, room });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
