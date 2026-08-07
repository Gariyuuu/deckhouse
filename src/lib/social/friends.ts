import "server-only";
import { and, eq, or } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { friendRequests, friendships, users } from "@/lib/db/schema";

/** Friendship rows store the pair in a stable order so the unique index can't be bypassed. */
function orderedPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

export async function listFriends(userId: string) {
  const rows = await db
    .select()
    .from(friendships)
    .where(or(eq(friendships.userAId, userId), eq(friendships.userBId, userId)));

  const friendIds = rows.map((r) => (r.userAId === userId ? r.userBId : r.userAId));
  if (friendIds.length === 0) return [];

  return db.query.users.findMany({
    where: (u, { inArray }) => inArray(u.id, friendIds),
    columns: {
      id: true,
      username: true,
      displayName: true,
      avatarUrl: true,
      level: true,
    },
  });
}

export async function listIncomingRequests(userId: string) {
  const rows = await db
    .select({
      id: friendRequests.id,
      createdAt: friendRequests.createdAt,
      fromUser: {
        id: users.id,
        username: users.username,
        displayName: users.displayName,
        avatarUrl: users.avatarUrl,
      },
    })
    .from(friendRequests)
    .innerJoin(users, eq(users.id, friendRequests.fromUserId))
    .where(and(eq(friendRequests.toUserId, userId), eq(friendRequests.status, "pending")));
  return rows;
}

export async function sendFriendRequest(fromUserId: string, toUsername: string) {
  const target = await db.query.users.findFirst({ where: eq(users.username, toUsername) });
  if (!target) throw new Error("No player found with that username");
  if (target.id === fromUserId) throw new Error("You can't friend yourself");

  const [a, b] = orderedPair(fromUserId, target.id);
  const existingFriendship = await db.query.friendships.findFirst({
    where: and(eq(friendships.userAId, a), eq(friendships.userBId, b)),
  });
  if (existingFriendship) throw new Error("Already friends");

  const existingRequest = await db.query.friendRequests.findFirst({
    where: and(
      eq(friendRequests.fromUserId, fromUserId),
      eq(friendRequests.toUserId, target.id),
      eq(friendRequests.status, "pending")
    ),
  });
  if (existingRequest) throw new Error("Request already sent");

  await db.insert(friendRequests).values({ fromUserId, toUserId: target.id });
  return target;
}

export async function respondToRequest(userId: string, requestId: string, accept: boolean) {
  const request = await db.query.friendRequests.findFirst({ where: eq(friendRequests.id, requestId) });
  if (!request || request.toUserId !== userId) throw new Error("Request not found");

  await db
    .update(friendRequests)
    .set({ status: accept ? "accepted" : "declined" })
    .where(eq(friendRequests.id, requestId));

  if (accept) {
    const [a, b] = orderedPair(request.fromUserId, request.toUserId);
    await db.insert(friendships).values({ userAId: a, userBId: b }).onConflictDoNothing();
  }
}

export async function removeFriend(userId: string, friendId: string) {
  const [a, b] = orderedPair(userId, friendId);
  await db
    .delete(friendships)
    .where(and(eq(friendships.userAId, a), eq(friendships.userBId, b)));
}
