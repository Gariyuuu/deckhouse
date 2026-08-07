import Link from "next/link";
import { Bot, Users2, GraduationCap, Trophy } from "lucide-react";
import { GameCard } from "@/components/games/game-card";
import { GAMES } from "@/lib/games/registry";
import { Button } from "@/components/ui/button";

export default function PlayHubPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12">
      <div className="mb-10">
        <h1 className="font-heading text-3xl font-bold">Play</h1>
        <p className="text-muted-foreground">Choose a table. Every game supports AI practice and friends.</p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {GAMES.map((game) => (
          <GameCard key={game.id} game={game} />
        ))}
      </div>

      <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <QuickLink
          href="/lobby"
          icon={Users2}
          title="Browse Lobby"
          desc="Find a public room or create your own"
        />
        <QuickLink href="/poker" icon={Bot} title="Practice vs. AI" desc="Jump into Hold'em against a bot table" />
        <QuickLink
          href="/tutorials"
          icon={GraduationCap}
          title="Tutorial Center"
          desc="Learn any of the five games step by step"
        />
      </div>

      <div className="mt-6 flex items-center justify-between rounded-xl border border-border bg-secondary/40 p-5">
        <div className="flex items-center gap-3">
          <Trophy className="size-6 text-amber-400" />
          <div>
            <p className="font-semibold">Career Mode</p>
            <p className="text-sm text-muted-foreground">Progress through venues, earn XP, unlock cosmetics.</p>
          </div>
        </div>
        <Button variant="secondary" asChild>
          <Link href="/career">View Career</Link>
        </Button>
      </div>
    </div>
  );
}

function QuickLink({
  href,
  icon: Icon,
  title,
  desc,
}: {
  href: string;
  icon: typeof Bot;
  title: string;
  desc: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-secondary/50"
    >
      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-gradient text-white">
        <Icon className="size-5" />
      </div>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted-foreground">{desc}</p>
      </div>
    </Link>
  );
}
