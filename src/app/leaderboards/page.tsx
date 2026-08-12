import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { db, safeQuery } from "@/lib/db/client";
import { playerGameStats, users, type GameId } from "@/lib/db/schema";
import { GAMES } from "@/lib/games/registry";

async function getBoard(game: GameId) {
  return safeQuery(
    () =>
      db
        .select({
          username: users.username,
          displayName: users.displayName,
          avatarUrl: users.avatarUrl,
          level: users.level,
          wins: playerGameStats.wins,
          gamesPlayed: playerGameStats.gamesPlayed,
          rating: playerGameStats.rating,
        })
        .from(playerGameStats)
        .innerJoin(users, eq(users.id, playerGameStats.userId))
        .where(eq(playerGameStats.game, game))
        .orderBy(desc(playerGameStats.rating))
        .limit(50),
    [],
  );
}

async function getXpBoard() {
  return safeQuery(
    () =>
      db
        .select({
          username: users.username,
          displayName: users.displayName,
          avatarUrl: users.avatarUrl,
          level: users.level,
          xp: users.xp,
        })
        .from(users)
        .orderBy(desc(users.xp))
        .limit(50),
    [],
  );
}

export default async function LeaderboardsPage() {
  const [xpBoard, ...gameBoards] = await Promise.all([
    getXpBoard(),
    ...GAMES.map((g) => getBoard(g.id)),
  ]);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <h1 className="font-heading text-3xl font-bold">Leaderboards</h1>
      <p className="mb-8 text-muted-foreground">Ranked by legitimate gameplay — never by wager size.</p>

      <Tabs defaultValue="xp">
        <TabsList className="mb-4 flex-wrap">
          <TabsTrigger value="xp">Overall XP</TabsTrigger>
          {GAMES.map((g) => (
            <TabsTrigger key={g.id} value={g.id}>
              {g.shortName}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="xp">
          <Board
            rows={xpBoard.map((r, i) => ({
              rank: i + 1,
              username: r.username,
              displayName: r.displayName,
              avatarUrl: r.avatarUrl,
              value: `${r.xp.toLocaleString()} XP`,
              sub: `Level ${r.level}`,
            }))}
            emptyLabel="No players yet — be the first!"
          />
        </TabsContent>

        {GAMES.map((g, i) => (
          <TabsContent key={g.id} value={g.id}>
            <Board
              rows={gameBoards[i].map((r, idx) => ({
                rank: idx + 1,
                username: r.username,
                displayName: r.displayName,
                avatarUrl: r.avatarUrl,
                value: `${r.rating} rating`,
                sub: `${r.wins} wins · ${r.gamesPlayed} played`,
              }))}
              emptyLabel={`No ${g.shortName} games recorded yet.`}
            />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

function Board({
  rows,
  emptyLabel,
}: {
  rows: Array<{ rank: number; username: string; displayName: string; avatarUrl: string | null; value: string; sub: string }>;
  emptyLabel: string;
}) {
  if (rows.length === 0) {
    return <p className="py-12 text-center text-sm text-muted-foreground">{emptyLabel}</p>;
  }
  return (
    <div className="space-y-1">
      {rows.map((r) => (
        <Link
          key={r.username}
          href={`/profile/${r.username}`}
          className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-secondary/60"
        >
          <span className="w-6 text-center text-sm font-semibold text-muted-foreground">{r.rank}</span>
          <Avatar className="size-8">
            <AvatarImage src={r.avatarUrl ?? undefined} />
            <AvatarFallback>{r.displayName[0]}</AvatarFallback>
          </Avatar>
          <div className="flex-1 truncate">
            <p className="truncate text-sm font-medium">{r.displayName}</p>
            <p className="truncate text-xs text-muted-foreground">{r.sub}</p>
          </div>
          <span className="text-sm font-semibold tabular-nums">{r.value}</span>
        </Link>
      ))}
    </div>
  );
}
