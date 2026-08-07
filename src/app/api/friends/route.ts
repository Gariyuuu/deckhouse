import { NextResponse } from "next/server";
import { requireProfile } from "@/lib/auth/current-user";
import { listFriends, listIncomingRequests } from "@/lib/social/friends";

export async function GET() {
  const profile = await requireProfile();
  const [friends, incoming] = await Promise.all([
    listFriends(profile.id),
    listIncomingRequests(profile.id),
  ]);
  return NextResponse.json({ friends, incoming });
}
