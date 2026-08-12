import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { db, safeQuery } from "@/lib/db/client";
import { playerGameStats, users } from "@/lib/db/schema";
import { getOrCreateProfile } from "@/lib/auth/current-user";
import { GAMES } from "@/lib/games/registry";

export default async function ProfilePage(props: PageProps<"/profile/[username]">) {
  const { username } = await props.params;

  if (username === "me") {
    const me = await getOrCreateProfile();
    if (!me) redirect("/sign-in");
    redirect(`/profile/${me.username}`);
  }

  const profile = await safeQuery(
    () => db.query.users.findFirst({ where: eq(users.username, username) }),
    undefined,
  );
  if (!profile) notFound();

  const stats = await safeQuery(
    () => db.select().from(playerGameStats).where(eq(playerGameStats.userId, profile.id)),
    [],
  );

  const statsByGame = Object.fromEntries(stats.map((s) => [s.game, s]));
  const totalGames = stats.reduce((sum, s) => sum + s.gamesPlayed, 0);
  const totalWins = stats.reduce((sum, s) => sum + s.wins, 0);
  const winPct = totalGames > 0 ? Math.round((totalWins / totalGames) * 100) : 0;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        <Avatar className="size-20">
          <AvatarImage src={profile.avatarUrl ?? undefined} />
          <AvatarFallback className="text-2xl">{profile.displayName[0]}</AvatarFallback>
        </Avatar>
        <div>
          <h1 className="font-heading text-2xl font-bold">{profile.displayName}</h1>
          <p className="text-muted-foreground">@{profile.username}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start">
            <Badge variant="secondary">Level {profile.level}</Badge>
            <Badge variant="secondary">
              {profile.careerDivision} {"I".repeat(Math.max(0, 4 - profile.careerTier))}
            </Badge>
            {profile.favoriteGame && <Badge variant="secondary">Favorite: {profile.favoriteGame}</Badge>}
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="XP" value={profile.xp.toLocaleString()} />
        <Stat label="Games played" value={totalGames.toLocaleString()} />
        <Stat label="Wins" value={totalWins.toLocaleString()} />
        <Stat label="Win rate" value={`${winPct}%`} />
      </div>

      <h2 className="mt-10 mb-4 font-heading text-lg font-semibold">Game stats</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {GAMES.map((g) => {
          const s = statsByGame[g.id];
          return (
            <div key={g.id} className="rounded-xl border border-border bg-card p-4">
              <p className="font-semibold">{g.shortName}</p>
              {s ? (
                <p className="mt-1 text-sm text-muted-foreground">
                  {s.gamesPlayed} played · {s.wins} wins · {s.rating} rating
                </p>
              ) : (
                <p className="mt-1 text-sm text-muted-foreground">Not played yet</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 text-center">
      <p className="font-heading text-2xl font-bold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
