import Link from "next/link";
import { redirect } from "next/navigation";
import { Users, Bot, Lock, Plus } from "lucide-react";
import { getOrCreateProfile } from "@/lib/auth/current-user";
import { listPublicRooms } from "@/lib/rooms/rooms";
import { getRoomMembers } from "@/lib/rooms/rooms";
import { GAMES, getGame } from "@/lib/games/registry";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CreateRoomDialog } from "@/components/lobby/create-room-dialog";
import type { GameId } from "@/lib/db/schema";

export default async function LobbyPage(props: PageProps<"/lobby">) {
  const profile = await getOrCreateProfile();
  if (!profile) redirect("/sign-in?redirect_url=/lobby");

  const searchParams = await props.searchParams;
  const gameFilter = typeof searchParams.game === "string" ? (searchParams.game as GameId) : undefined;

  const rooms = await listPublicRooms(gameFilter);
  const roomsWithCounts = await Promise.all(
    rooms.map(async (room) => ({ room, memberCount: (await getRoomMembers(room.id)).length }))
  );

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-heading text-3xl font-bold">Lobby</h1>
          <p className="text-muted-foreground">Public rooms open right now.</p>
        </div>
        <CreateRoomDialog
          game={gameFilter ?? "poker"}
          trigger={
            <Button className="bg-brand-gradient text-white hover:opacity-90">
              <Plus className="size-4" /> Create room
            </Button>
          }
        />
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        <Link href="/lobby">
          <Badge variant={!gameFilter ? "default" : "outline"} className="cursor-pointer px-3 py-1">
            All games
          </Badge>
        </Link>
        {GAMES.filter((g) => g.status === "live").map((g) => (
          <Link key={g.id} href={`/lobby?game=${g.id}`}>
            <Badge variant={gameFilter === g.id ? "default" : "outline"} className="cursor-pointer px-3 py-1">
              {g.shortName}
            </Badge>
          </Link>
        ))}
      </div>

      {roomsWithCounts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center">
          <p className="font-medium">No public rooms yet.</p>
          <p className="mb-4 text-sm text-muted-foreground">Be the first to open a table.</p>
          <div className="flex justify-center gap-2">
            <CreateRoomDialog
              game={gameFilter ?? "poker"}
              trigger={<Button variant="secondary">Create Room</Button>}
            />
            <Link href="/poker">
              <Button variant="outline">
                <Bot className="size-4" /> Play AI
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {roomsWithCounts.map(({ room, memberCount }) => {
            const meta = getGame(room.game);
            return (
              <Link
                key={room.id}
                href={`/${room.game}/${room.code}`}
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-secondary/50"
              >
                <div className="flex-1">
                  <p className="font-semibold">{room.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {meta?.shortName ?? room.game} · {memberCount}/{room.maxPlayers} players
                  </p>
                </div>
                {!room.isPublic && <Lock className="size-4 text-muted-foreground" />}
                <Badge variant="secondary">
                  <Users className="size-3" /> {memberCount}/{room.maxPlayers}
                </Badge>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
