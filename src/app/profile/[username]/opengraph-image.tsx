import { ImageResponse } from "next/og";
import { eq } from "drizzle-orm";
import { db, safeQuery } from "@/lib/db/client";
import { playerGameStats, users } from "@/lib/db/schema";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Without a per-param rendering guard, Next statically optimizes this
// dynamic-segment image route to a single paramless fallback at build time
// and every real username 404s (confirmed bug, see vantage-chess this
// session). generateStaticParams isn't viable here — usernames come from an
// unbounded, ever-growing Drizzle table, not a fixed static list.
//
// Cost fix (portfolio has a documented 3-incident history of exactly this
// shape — see anibrief/ANIBRIEF_VERCEL_COST_AUDIT.md): a bare force-dynamic
// fix still renders a full ImageResponse for ANY username, real or not, on
// an unbounded, uncacheable, publicly crawlable route backed by a table with
// only one real row. Two changes close that: (1) the miss path below returns
// before the second query and before any ImageResponse/Satori work runs —
// the cost of a nonexistent username is one indexed read (`users_username_idx`
// on `users.username`), not a render; (2) `revalidate` below lets Next cache
// each real username's card for an hour after first render instead of
// re-querying/re-rendering on every hit, while a repeatedly-hit fake username
// still only ever costs its cached 404, not a repeat query.
export const revalidate = 3600;

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;

  const profile = await safeQuery(
    () => db.query.users.findFirst({ where: eq(users.username, username) }),
    undefined,
  );

  if (!profile) {
    return new Response("Not Found", { status: 404 });
  }

  const stats = await safeQuery(
    () => db.select().from(playerGameStats).where(eq(playerGameStats.userId, profile.id)),
    [],
  );

  const totalGames = stats.reduce((sum, s) => sum + s.gamesPlayed, 0);
  const totalWins = stats.reduce((sum, s) => sum + s.wins, 0);
  const winPct = totalGames > 0 ? Math.round((totalWins / totalGames) * 100) : 0;

  const displayName = profile.displayName ?? username;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(circle at 30% 20%, #1a1e33 0%, #0f1220 60%)",
        }}
      >
        <div style={{ fontSize: 30, color: "#9ca3af", display: "flex" }}>Deckhouse</div>
        <div style={{ marginTop: 12, fontSize: 80, fontWeight: 800, color: "#f5f5f7", display: "flex" }}>
          {displayName}
        </div>
        <div style={{ marginTop: 4, fontSize: 30, color: "#9ca3af", display: "flex" }}>@{username}</div>
        <div style={{ display: "flex", gap: 48, marginTop: 40 }}>
          <Stat label="Level" value={String(profile.level)} />
          <Stat label="Games" value={String(totalGames)} />
          <Stat label="Wins" value={String(totalWins)} />
          <Stat label="Win rate" value={`${winPct}%`} />
        </div>
      </div>
    ),
    { ...size },
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ fontSize: 48, fontWeight: 700, color: "#f5f5f7", display: "flex" }}>{value}</div>
      <div style={{ fontSize: 22, color: "#9ca3af", display: "flex" }}>{label}</div>
    </div>
  );
}
