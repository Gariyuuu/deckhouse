import Link from "next/link";
import { Users, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { GameMeta } from "@/lib/games/registry";
import { cn } from "@/lib/utils";

export function GameCard({ game }: { game: GameMeta }) {
  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-transform hover:-translate-y-1">
      <div className={cn("relative flex h-28 items-end bg-gradient-to-br p-4", game.accent)}>
        <span className="font-heading text-2xl font-bold text-white drop-shadow-sm">
          {game.shortName}
        </span>
        {game.status === "coming-soon" && (
          <Badge className="absolute right-3 top-3 border-0 bg-black/30 text-white backdrop-blur">
            Coming soon
          </Badge>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <p className="text-sm text-muted-foreground">{game.description}</p>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Users className="size-3.5" /> {game.players}
          </span>
          <span>·</span>
          <span>{game.difficulty}</span>
        </div>
        <div className="mt-auto flex gap-2 pt-2">
          <Button variant="secondary" size="sm" className="flex-1" asChild>
            <Link href={`/tutorials/${game.id}`}>Tutorial</Link>
          </Button>
          {game.status === "live" ? (
            <Button size="sm" className="flex-1 bg-brand-gradient text-white hover:opacity-90" asChild>
              <Link href={game.route}>
                <Sparkles className="size-3.5" /> Play
              </Link>
            </Button>
          ) : (
            <Button size="sm" className="flex-1" disabled>
              <Sparkles className="size-3.5" /> Play
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
