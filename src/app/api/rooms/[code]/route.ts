import { NextResponse } from "next/server";
import { getRoomByCode, getRoomMembers } from "@/lib/rooms/rooms";

export async function GET(_req: Request, ctx: RouteContext<"/api/rooms/[code]">) {
  const { code } = await ctx.params;
  const room = await getRoomByCode(code);
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });

  const members = await getRoomMembers(room.id);
  return NextResponse.json({ room, members });
}
