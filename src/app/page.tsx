import Link from "next/link";
import { Sparkles, Users2, Bot, TrendingUp, Palette, Smartphone, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GameCard } from "@/components/games/game-card";
import { FloatingCards } from "@/components/landing/floating-cards";
import { GAMES } from "@/lib/games/registry";

const WHY_PLAY = [
  { icon: Users2, title: "Private rooms", desc: "Spin up a room, share a code, and play with friends in seconds." },
  { icon: Bot, title: "AI opponents", desc: "Practice against personality-driven bots any time, no lobby required." },
  { icon: TrendingUp, title: "Career progression", desc: "One XP and rank system that follows you across every table." },
  { icon: Sparkles, title: "Five games", desc: "Hold'em, Blackjack, Baccarat, Dou Dizhu, and Old Maid — all in one hub." },
  { icon: Palette, title: "Custom themes", desc: "Unlock table felts, card backs, and backgrounds as you play." },
  { icon: Smartphone, title: "Play anywhere", desc: "A responsive table that feels right on desktop, tablet, or phone." },
];

export default function LandingPage() {
  return (
    <div className="flex flex-1 flex-col">
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/15 via-background to-background" />
        <FloatingCards />
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-4 py-24 text-center sm:py-32">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs font-medium text-muted-foreground">
            <ShieldCheck className="size-3.5" /> Social gameplay only — no real-money betting, ever
          </span>
          <h1 className="font-heading text-4xl font-bold tracking-tight sm:text-6xl">
            Your table. Your friends.
            <br />
            <span className="text-brand-gradient">Every game.</span>
          </h1>
          <p className="max-w-xl text-balance text-lg text-muted-foreground">
            Deckhouse is a social card game hub — Texas Hold&apos;em, Blackjack, Baccarat, Dou Dizhu,
            and Old Maid — with real multiplayer, sharp AI, and a career that ties it all together.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button size="lg" className="bg-brand-gradient text-white hover:opacity-90" asChild>
              <Link href="/play">
                <Sparkles /> Play Now
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/lobby">
                <Users2 /> Play With Friends
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-16">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="font-heading text-2xl font-bold sm:text-3xl">Pick your game</h2>
            <p className="text-muted-foreground">Five tables, one hub. New to a game? Start with the tutorial.</p>
          </div>
          <Button variant="ghost" asChild className="hidden sm:inline-flex">
            <Link href="/play">See all →</Link>
          </Button>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {GAMES.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      </section>

      <section className="border-t border-border bg-secondary/30">
        <div className="mx-auto max-w-7xl px-4 py-16">
          <h2 className="mb-10 text-center font-heading text-2xl font-bold sm:text-3xl">Why play Deckhouse?</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {WHY_PLAY.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex gap-4 rounded-xl border border-border bg-card p-5">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-gradient text-white">
                  <Icon className="size-5" />
                </div>
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="text-sm text-muted-foreground">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto flex max-w-3xl flex-col items-center gap-4 px-4 py-20 text-center">
        <h2 className="font-heading text-2xl font-bold sm:text-3xl">Ready to sit down?</h2>
        <p className="text-muted-foreground">
          All chips, coins, XP, and cosmetics are fictional in-game rewards — nothing here can be bought
          with or cashed out for real money.
        </p>
        <Button size="lg" className="bg-brand-gradient text-white hover:opacity-90" asChild>
          <Link href="/play">
            <Sparkles /> Enter the hub
          </Link>
        </Button>
      </section>
    </div>
  );
}
